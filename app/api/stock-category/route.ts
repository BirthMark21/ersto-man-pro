import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { StockCategorySubschema } from "@/models/Stock";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { validateAndSanitize } from "@/lib/validation";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    const categories = await db
      .collection("stock_categories")
      .find({})
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("stock_categories").countDocuments();

    return NextResponse.json({
      success: true,
      message: "Stock categories retrieved successfully",
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  }
);

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    
    const validationResult = validateAndSanitize(StockCategorySubschema, body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid stock category data", validationResult.errors);
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_categories").insertOne({
      ...validationResult.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    logger.info("Stock category created", "POST /api/stock-category", {
      categoryId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Stock category created successfully",
      data: { id: result.insertedId },
    }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER"] }
);
