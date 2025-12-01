import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ReservationSchema } from "@/models/Reservation";
import { validateAndSanitize, validateObjectId } from "@/lib/validation";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { UserRole } from "@/models/User";
import { ObjectId } from "mongodb";

// GET - Get single reservation
export const GET = createGetRoute(
  async (req: NextRequest, session, params) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid reservation ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const reservation = await db.collection("reservations").findOne({ _id: new ObjectId(id) });

    if (!reservation) {
      return NextResponse.json(
        { success: false, message: "Reservation not found" },
        { status: 404 }
      );
    }

    // If user is CUSTOMER, only allow access to their own reservations
    if (session?.user?.role === UserRole.CUSTOMER && reservation.customerEmail !== session.user.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: reservation,
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB, UserRole.POS, UserRole.CUSTOMER],
  }
);

// PUT - Update reservation
export const PUT = createPutRoute(
  async (req: NextRequest, session, params) => {
    const { id } = await params;
    const body = await req.json();

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid reservation ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const reservation = await db.collection("reservations").findOne({ _id: new ObjectId(id) });

    if (!reservation) {
      return NextResponse.json(
        { success: false, message: "Reservation not found" },
        { status: 404 }
      );
    }

    const updateData = {
      ...body,
      updatedAt: new Date(),
    };

    if (body.reservationDate) {
      updateData.reservationDate = new Date(body.reservationDate);
    }

    const validationResult = validateAndSanitize(ReservationSchema.partial(), updateData);
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: validationResult.errors },
        { status: 400 }
      );
    }

    await db.collection("reservations").updateOne(
      { _id: new ObjectId(id) },
      { $set: validationResult.data }
    );

    // Update table status if reservation status changed
    if (body.status) {
      if (body.status === "CONFIRMED" && reservation.status !== "CONFIRMED") {
        await db.collection("tables").updateOne(
          { tableNumber: reservation.tableNumber },
          { $set: { status: "RESERVED", reservationId: id } }
        );
      } else if (body.status === "CANCELLED" || body.status === "COMPLETED") {
        await db.collection("tables").updateOne(
          { tableNumber: reservation.tableNumber },
          { $set: { status: "AVAILABLE", $unset: { reservationId: "" } } }
        );
      }
    }

    const updatedReservation = await db.collection("reservations").findOne({ _id: new ObjectId(id) });

    return NextResponse.json({
      success: true,
      data: updatedReservation,
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB],
  }
);

// DELETE - Cancel reservation
export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid reservation ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const reservation = await db.collection("reservations").findOne({ _id: new ObjectId(id) });

    if (!reservation) {
      return NextResponse.json(
        { success: false, message: "Reservation not found" },
        { status: 404 }
      );
    }

    // If user is CUSTOMER, only allow cancellation of their own reservations
    if (session?.user?.role === UserRole.CUSTOMER && reservation.customerEmail !== session.user.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized - You can only cancel your own reservations" },
        { status: 403 }
      );
    }

    // Update reservation status to CANCELLED instead of deleting
    await db.collection("reservations").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "CANCELLED", updatedAt: new Date() } }
    );

    // Update table status
    await db.collection("tables").updateOne(
      { tableNumber: reservation.tableNumber },
      { $set: { status: "AVAILABLE", $unset: { reservationId: "" } } }
    );

    return NextResponse.json({
      success: true,
      message: "Reservation cancelled successfully",
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB, UserRole.CUSTOMER],
  }
);

