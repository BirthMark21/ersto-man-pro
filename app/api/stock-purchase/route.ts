import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { PurchaseSchema } from "@/models/Stock";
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
    
    const purchases = await db
      .collection("stock_purchases")
      .find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("stock_purchases").countDocuments();

    return NextResponse.json({
      success: true,
      purchases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    
    const validationResult = validateAndSanitize(PurchaseSchema, body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid purchase data", validationResult.errors);
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_purchases").insertOne({
      ...validationResult.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    logger.info("Stock purchase created", "POST /api/stock-purchase", {
      purchaseId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, id: result.insertedId }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);
