import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { StockSchema } from "@/models/Stock";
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
    
    const stocks = await db
      .collection("stocks")
      .find()
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("stocks").countDocuments();

    return NextResponse.json({
      success: true,
      message: "Stocks retrieved successfully",
      data: stocks,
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
    
    // Validate and sanitize
    const validationResult = validateAndSanitize(StockSchema, body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid stock data", validationResult.errors);
    }
    
    const parsedData = {
      ...validationResult.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stocks").insertOne(parsedData);

    if (!result.acknowledged) {
      throw new ValidationError("Failed to insert stock");
    }

    logger.info("Stock created", "POST /api/stock", {
      stockId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Stock added successfully",
      data: { id: result.insertedId },
    }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);
