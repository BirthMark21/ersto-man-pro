import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { TableSchema } from "@/models/Table";
import { validateAndSanitize, validateObjectId } from "@/lib/validation";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { UserRole } from "@/models/User";
import { ObjectId } from "mongodb";

// GET - Get single table
export const GET = createGetRoute(
  async (req: NextRequest, session, params) => {
    const { id } = params;
    
    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const table = await db.collection("tables").findOne({ _id: new ObjectId(id) });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    // Get current order if exists
    const activeOrder = await db.collection("orders").findOne({
      tableNumber: table.tableNumber,
      status: { $in: ["PENDING", "CONFIRMED", "PREPARING", "READY", "AWAITING_APPROVAL"] },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...table,
        currentOrder: activeOrder || null,
      },
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB, UserRole.POS, UserRole.KITCHEN],
  }
);

// PUT - Update table
export const PUT = createPutRoute(
  async (req: NextRequest, session, params) => {
    const { id } = params;
    const body = await req.json();

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const table = await db.collection("tables").findOne({ _id: new ObjectId(id) });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    // If table number is being changed, check for duplicates
    if (body.tableNumber && body.tableNumber !== table.tableNumber) {
      const existingTable = await db.collection("tables").findOne({
        tableNumber: body.tableNumber,
        _id: { $ne: new ObjectId(id) },
      });

      if (existingTable) {
        return NextResponse.json(
          { success: false, message: "Table number already exists" },
          { status: 400 }
        );
      }
    }

    const updateData = {
      ...body,
      updatedAt: new Date(),
    };

    const validationResult = validateAndSanitize(TableSchema.partial(), updateData);
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: validationResult.errors },
        { status: 400 }
      );
    }

    await db.collection("tables").updateOne(
      { _id: new ObjectId(id) },
      { $set: validationResult.data }
    );

    const updatedTable = await db.collection("tables").findOne({ _id: new ObjectId(id) });

    return NextResponse.json({
      success: true,
      data: updatedTable,
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB],
  }
);

// DELETE - Delete table
export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params) => {
    const { id } = params;

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const table = await db.collection("tables").findOne({ _id: new ObjectId(id) });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    // Check if table has active orders
    const activeOrder = await db.collection("orders").findOne({
      tableNumber: table.tableNumber,
      status: { $in: ["PENDING", "CONFIRMED", "PREPARING", "READY", "AWAITING_APPROVAL"] },
    });

    if (activeOrder) {
      return NextResponse.json(
        { success: false, message: "Cannot delete table with active orders" },
        { status: 400 }
      );
    }

    await db.collection("tables").deleteOne({ _id: new ObjectId(id) });

    return NextResponse.json({
      success: true,
      message: "Table deleted successfully",
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN],
  }
);

