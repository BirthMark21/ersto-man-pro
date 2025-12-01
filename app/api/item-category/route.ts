import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { validateItemCategoryData } from "@/models/Item";
import { uploadImage } from "@/utils/uploadImages";
import { ObjectId } from "mongodb";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();

    if (body.imageBase64 && typeof body.imageBase64 === 'string') {
      body.imageUrl = await uploadImage(body.imageBase64);
      delete body.imageBase64;
    }

    const parsed = validateItemCategoryData({
      ...body,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const client = await clientPromise;
    const db = client.db();

    const result = await db.collection("itemCategories").insertOne({
      ...parsed,
      _id: new ObjectId(),
    });

    if (!result.acknowledged) {
      throw new ValidationError("Failed to create category");
    }

    logger.info("Item category created", "POST /api/item-category", {
      categoryId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Category created successfully",
      data: {
        _id: result.insertedId,
        ...parsed,
      },
    }, { status: 201 });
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
    
    const categories = await db
      .collection("itemCategories")
      .find({})
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("itemCategories").countDocuments();

    return NextResponse.json({
      success: true,
      message: "Item categories retrieved successfully",
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { requireAuth: false } // Public route
);
