import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ReservationSchema } from "@/models/Reservation";
import { validateAndSanitize } from "@/lib/validation";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { UserRole } from "@/models/User";
import { ObjectId } from "mongodb";

// GET - List reservations
export const GET = createGetRoute(
  async (req: NextRequest, session) => {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const status = searchParams.get("status");
    const tableNumber = searchParams.get("tableNumber");
    const email = searchParams.get("email"); // For customer filtering

    const client = await clientPromise;
    const db = client.db();
    const query: any = {};

    // If user is CUSTOMER, only show their reservations
    if (session?.user?.role === UserRole.CUSTOMER || email) {
      query.customerEmail = email || session?.user?.email;
    }

    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      query.reservationDate = { $gte: startDate, $lte: endDate };
    }

    if (status) {
      query.status = status;
    }

    if (tableNumber) {
      query.tableNumber = tableNumber;
    }

    const reservations = await db
      .collection("reservations")
      .find(query)
      .sort({ reservationDate: 1, reservationTime: 1 })
      .toArray();

    return NextResponse.json({
      success: true,
      data: reservations,
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB, UserRole.POS, UserRole.CUSTOMER],
  }
);

// POST - Create reservation
export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    let body;
    try {
      body = await req.json();
    } catch (error) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!body.tableId && !body.tableNumber) {
      return NextResponse.json(
        { success: false, message: "Table ID or number is required" },
        { status: 400 }
      );
    }

    if (!body.customerName || !body.customerEmail) {
      return NextResponse.json(
        { success: false, message: "Customer name and email are required" },
        { status: 400 }
      );
    }

    if (!body.reservationDate || !body.reservationTime) {
      return NextResponse.json(
        { success: false, message: "Reservation date and time are required" },
        { status: 400 }
      );
    }

    if (!body.numberOfGuests || body.numberOfGuests < 1) {
      return NextResponse.json(
        { success: false, message: "Number of guests must be at least 1" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Check table availability - support both tableId and tableNumber
    let table;
    if (body.tableId) {
      table = await db.collection("tables").findOne({
        _id: new ObjectId(body.tableId),
      });
    } else if (body.tableNumber) {
      table = await db.collection("tables").findOne({
        tableNumber: body.tableNumber,
      });
    }

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    if (table.status === "OUT_OF_SERVICE") {
      return NextResponse.json(
        { success: false, message: "Table is out of service" },
        { status: 400 }
      );
    }

    // Check if table is already reserved at this time
    // Only CONFIRMED reservations block tables - PENDING reservations can be approved later
    const reservationDate = new Date(body.reservationDate);
    const existingReservation = await db.collection("reservations").findOne({
      tableNumber: table.tableNumber,
      reservationDate: {
        $gte: new Date(reservationDate.setHours(0, 0, 0, 0)),
        $lte: new Date(reservationDate.setHours(23, 59, 59, 999)),
      },
      reservationTime: body.reservationTime,
      status: { $in: ["CONFIRMED", "SEATED"] }, // Only confirmed/seated reservations block tables
    });

    if (existingReservation) {
      return NextResponse.json(
        { success: false, message: "Table is already reserved at this time" },
        { status: 400 }
      );
    }

    // Generate confirmation code
    const confirmationCode = `RES-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // If user is logged in, use their email and name, otherwise use provided values
    const customerEmail = session?.user?.email || body.customerEmail;
    const customerName = session?.user?.name || body.customerName;

    // Ensure tableNumber is a string
    const tableNumberStr = String(table.tableNumber);
    
    // Ensure numberOfGuests is a number
    const numberOfGuestsNum = typeof body.numberOfGuests === 'number' 
      ? body.numberOfGuests 
      : parseInt(String(body.numberOfGuests), 10) || 1;

    // Prepare reservation data - schema will handle type transformations
    const reservationData: any = {
      tableId: table._id.toString(),
      tableNumber: tableNumberStr,
      customerName: customerName || "",
      customerEmail: customerEmail || "",
      numberOfGuests: numberOfGuestsNum,
      reservationDate: body.reservationDate, // Keep as string, schema will transform to Date
      reservationTime: body.reservationTime || "",
      confirmationCode,
      status: body.status || "PENDING",
      reminderSent: false,
    };

    // Only include optional fields if they have values
    if (body.customerPhone && body.customerPhone.trim() !== "") {
      reservationData.customerPhone = body.customerPhone;
    }
    if (body.specialRequests && body.specialRequests.trim() !== "") {
      reservationData.specialRequests = body.specialRequests;
    }

    const validationResult = validateAndSanitize(ReservationSchema, reservationData);
    if (!validationResult.success) {
      console.error("Reservation validation failed:", JSON.stringify(validationResult.errors.issues, null, 2));
      const errorMessages = validationResult.errors.issues?.map((err: any) => 
        `${err.path.join('.')}: ${err.message}`
      ).join(', ') || "Validation failed";
      
      return NextResponse.json(
        { 
          success: false, 
          message: "Validation failed", 
          errors: validationResult.errors.issues || [],
          errorDetails: errorMessages,
          receivedData: {
            tableNumber: reservationData.tableNumber,
            customerName: reservationData.customerName,
            customerEmail: reservationData.customerEmail,
            customerPhone: reservationData.customerPhone,
            numberOfGuests: reservationData.numberOfGuests,
            reservationDate: reservationData.reservationDate,
            reservationTime: reservationData.reservationTime,
          }
        },
        { status: 400 }
      );
    }

    const { _id, ...reservationDataWithoutId } = validationResult.data as any;
    const result = await db.collection("reservations").insertOne(reservationDataWithoutId);

    // Update table status if needed
    if (reservationData.status === "CONFIRMED") {
      await db.collection("tables").updateOne(
        { _id: table._id },
        { $set: { status: "RESERVED", reservationId: result.insertedId.toString() } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          _id: result.insertedId,
          ...reservationDataWithoutId,
        },
      },
      { status: 201 }
    );
  },
  {
    requireAuth: false, // Allow public reservations
  }
);

