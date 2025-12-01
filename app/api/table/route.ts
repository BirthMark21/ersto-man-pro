import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/auth";
import clientPromise from "@/lib/mongodb";
import { TableSchema, TableStatus } from "@/models/Table";
import { validateAndSanitize } from "@/lib/validation";
import { withErrorHandler } from "@/lib/api-error-handler";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { UserRole } from "@/models/User";
import QRCode from "qrcode";

// GET - List all tables
export const GET = createGetRoute(
  async (req: NextRequest, session) => {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const section = searchParams.get("section");
    const tableNumber = searchParams.get("tableNumber"); // For QR code validation

    const client = await clientPromise;
    const db = client.db();
    const query: any = {};

    // If tableNumber is provided (for QR code validation), allow public access
    if (tableNumber) {
      // For QR code validation, check if table exists and is active
      // Handle both string and number tableNumber types
      const tableNum = String(tableNumber).trim()
      if (tableNum && !isNaN(Number(tableNum))) {
        // Try to match as both string and number
        query.$or = [
          { tableNumber: tableNum },
          { tableNumber: Number(tableNum) }
        ]
      } else {
        // If not a number, just match as string
        query.tableNumber = tableNum
      }
      query.isActive = true; // Only active tables can be used for QR orders
      // Don't require specific status for QR orders - let the order system handle it
    } else {
      // For listing tables:
      // - Customers see only AVAILABLE & active tables
      // - Staff/admin can optionally filter by status/section
      if (session?.user?.role === UserRole.CUSTOMER) {
        query.status = "AVAILABLE";
        query.isActive = true;
      } else {
        if (status) {
          query.status = status;
        }
        if (section) {
          query["location.section"] = section;
        }
      }
    }

    const tables = await db.collection("tables").find(query).sort({ tableNumber: 1 }).toArray();

    // Get current orders for each table
    const tableNumbers = tables.map((t) => t.tableNumber);
    const activeOrders = await db
      .collection("orders")
      .find({
        tableNumber: { $in: tableNumbers },
        status: { $in: ["PENDING", "CONFIRMED", "PREPARING", "READY", "AWAITING_APPROVAL"] },
      })
      .toArray();

    // Map orders to tables
    const orderMap = new Map(activeOrders.map((o) => [o.tableNumber, o]));

    const tablesWithOrders = tables.map((table) => ({
      ...table,
      currentOrder: orderMap.get(table.tableNumber) || null,
    }));

    return NextResponse.json({
      success: true,
      data: tablesWithOrders,
    });
  },
  {
    requireAuth: false, // Public for QR validation; listing is filtered by role inside handler
  }
);

// POST - Create a new table
export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db();

    // Check if table number already exists
    const existingTable = await db.collection("tables").findOne({
      tableNumber: body.tableNumber,
    });

    if (existingTable) {
      return NextResponse.json(
        { success: false, message: "Table number already exists" },
        { status: 400 }
      );
    }

    // Generate QR code URL
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const qrData = `${baseUrl}/order/qr?table=${body.tableNumber}`;
    const qrCode = await QRCode.toDataURL(qrData);

    // Prepare location object - only include if section is provided and not empty
    let location = undefined;
    if (body.location?.section && body.location.section.trim() !== "") {
      location = {
        section: body.location.section.trim(),
        x: body.location.x,
        y: body.location.y,
      };
    }

    const tableData = {
      tableNumber: body.tableNumber?.trim() || "",
      name: body.name?.trim() || undefined,
      capacity: Number(body.capacity),
      status: (body.status || "AVAILABLE") as any,
      location: location,
      qrCode: qrCode,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const validationResult = validateAndSanitize(TableSchema, tableData);
    if (!validationResult.success) {
      // Format Zod errors for better readability
      const errorMessages = validationResult.errors.errors.map((err: any) => {
        const path = err.path.join(".");
        return `${path ? `${path}: ` : ""}${err.message}`;
      });
      
      console.error("Table validation errors:", errorMessages);
      console.error("Received data:", JSON.stringify(tableData, null, 2));
      
      return NextResponse.json(
        { 
          success: false, 
          message: "Validation failed", 
          errors: errorMessages
        },
        { status: 400 }
      );
    }

    const { _id, ...tableDataWithoutId } = validationResult.data as any;
    const result = await db.collection("tables").insertOne(tableDataWithoutId);

    return NextResponse.json(
      {
        success: true,
        data: {
          _id: result.insertedId,
          ...tableDataWithoutId,
        },
      },
      { status: 201 }
    );
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB],
  }
);

