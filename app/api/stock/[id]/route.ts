import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { StockSchema } from "@/models/Stock";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid stock ID format");
    }

    const client = await clientPromise;
    const db = client.db();
    const stock = await db.collection("stocks").findOne({ _id: new ObjectId(id) });

    if (!stock) {
      throw new NotFoundError("Stock not found");
    }

    return NextResponse.json({
      success: true,
      message: "Stock retrieved successfully",
      data: stock,
    }, { status: 200 });
  }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid stock ID format");
    }

    const body = await req.json();
    const { name, categoryId, unit, minimumStock, currentStock, currentUnitPrice, isActive } = body;

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (name) updateData.name = name;
    if (categoryId) updateData.categoryId = categoryId;
    if (unit) updateData.unit = unit;
    if (minimumStock !== undefined) updateData.minimumStock = minimumStock;
    if (currentStock !== undefined) updateData.currentStock = currentStock;
    if (currentUnitPrice !== undefined) updateData.currentUnitPrice = currentUnitPrice;
    if (isActive !== undefined) updateData.isActive = isActive;

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stocks").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Stock not found");
    }

    logger.info("Stock updated", "PUT /api/stock/[id]", {
      stockId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Stock updated successfully",
      data: { modifiedCount: result.modifiedCount },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid stock ID format");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stocks").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Stock not found");
    }

    logger.info("Stock deleted", "DELETE /api/stock/[id]", {
      stockId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Stock deleted successfully",
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER"] }
);
