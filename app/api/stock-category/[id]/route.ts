import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { StockCategorySubschema } from "@/models/Stock";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid category ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const category = await db.collection("stock_categories").findOne({ _id: new ObjectId(id) });

    if (!category) {
      throw new NotFoundError("Category not found");
    }

    return NextResponse.json({ success: true, data: category }, { status: 200 });
  }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid category ID");
    }

    const body = await req.json();
    const parsed = StockCategorySubschema.partial().parse(body);

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_categories").updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...parsed, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Category not found");
    }

    logger.info("Stock category updated", "PUT /api/stock-category/[id]", {
      categoryId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Category updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid category ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_categories").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Category not found");
    }

    logger.info("Stock category deleted", "DELETE /api/stock-category/[id]", {
      categoryId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Category deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER"] }
);
