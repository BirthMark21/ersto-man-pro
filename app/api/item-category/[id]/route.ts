import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { validateItemCategoryData } from "@/models/Item";
import { uploadImage } from "@/utils/uploadImages";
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
    const category = await db.collection("itemCategories").findOne({ _id: new ObjectId(id) });

    if (!category) {
      throw new NotFoundError("Category not found");
    }

    return NextResponse.json({ success: true, data: category }, { status: 200 });
  },
  { requireAuth: false } // Public route
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid category ID");
    }

    const body = await req.json();

    // Process image upload if provided
    if (body.imageBase64 && typeof body.imageBase64 === 'string') {
      body.imageUrl = await uploadImage(body.imageBase64);
      delete body.imageBase64;
    }

    const parsed = validateItemCategoryData({
      ...body,
      updatedAt: new Date(),
    });

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("itemCategories").updateOne(
      { _id: new ObjectId(id) },
      { $set: parsed }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Category not found");
    }

    logger.info("Item category updated", "PUT /api/item-category/[id]", {
      categoryId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Category updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid category ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("itemCategories").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Category not found");
    }

    logger.info("Item category deleted", "DELETE /api/item-category/[id]", {
      categoryId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Category deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);
