import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { validateItemData } from "@/models/Item";
import { uploadImage } from "@/utils/uploadImages";
import { ObjectId } from "mongodb";
import { createPostRoute, createGetRoute } from "@/lib/api-wrapper";
import { ValidationError } from "@/lib/api-error-handler";
import { validateObjectId } from "@/lib/validation";
import { logger } from "@/lib/logger";

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    const dbClient = await clientPromise;
    const db = dbClient.db();
  
    // Check if image is Base64 and upload it
    let imageUrl = body.imageUrl;
    if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith("data:image/")) {
      imageUrl = await uploadImage(imageUrl);
    }
  
    // Validate data with model schema
    const validatedData = validateItemData({
      ...body,
      imageUrl,
    });
  
    // Ensure valid ObjectIds
    if (!ObjectId.isValid(validatedData.categoryId)) {
      throw new ValidationError("Invalid category ID");
    }
  
    validatedData.requiredStock.forEach((stock) => {
      if (!ObjectId.isValid(stock.stockId)) {
        throw new ValidationError(`Invalid stock ID: ${stock.stockId}`);
      }
    });
  
    // Insert into database
    const result = await db.collection("items").insertOne({
      ...validatedData,
      categoryId: new ObjectId(validatedData.categoryId),
      requiredStock: validatedData.requiredStock.map((stock) => ({
        stockId: new ObjectId(stock.stockId),
        quantity: stock.quantity,
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  
    logger.info("Item created", "POST /api/items", {
      itemId: result.insertedId,
      userId: session?.user?.id,
    });
  
    return NextResponse.json(
      {
        success: true,
        message: "Item created successfully",
        data: { ...validatedData, _id: result.insertedId },
      },
      { status: 201 }
    );
  },
  { allowedRoles: ["ADMIN", "FB"] }
);

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    // Only return active items for public access
    const items = await db
      .collection("items")
      .find({ isActive: true })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("items").countDocuments({ isActive: true });
    
    return NextResponse.json(
      { 
        success: true, 
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { status: 200 }
    );
  },
  { requireAuth: false } // Public endpoint - no authentication required for reading menu items
);
