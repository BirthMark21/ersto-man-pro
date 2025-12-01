import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { validateItemData } from "@/models/Item";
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
      throw new ValidationError("Invalid Item ID");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const item = await db.collection('items').findOne({ _id: new ObjectId(id) });

    if (!item) {
      throw new NotFoundError("Item not found");
    }

    return NextResponse.json({ success: true, data: item }, { status: 200 });
  }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid Item ID");
    }

    const body = await req.json();
    const dbClient = await clientPromise;
    const db = dbClient.db();

    let imageUrl = body.imageUrl;
    if (body.imageBase64 && typeof body.imageBase64 === 'string') {
      imageUrl = await uploadImage(body.imageBase64);
    }

    const validatedData = validateItemData({
      ...body,
      imageUrl,
    });

    if (!validateObjectId(validatedData.categoryId)) {
      throw new ValidationError("Invalid category ID");
    }

    validatedData.requiredStock.forEach((stock) => {
      if (!validateObjectId(stock.stockId)) {
        throw new ValidationError(`Invalid stock ID: ${stock.stockId}`);
      }
    });

    const updateResult = await db.collection("items").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...validatedData,
          categoryId: new ObjectId(validatedData.categoryId),
          requiredStock: validatedData.requiredStock.map((stock) => ({
            stockId: new ObjectId(stock.stockId),
            quantity: stock.quantity,
          })),
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.modifiedCount === 0) {
      throw new NotFoundError("Item not found or not updated");
    }

    logger.info("Item updated", "PUT /api/items/[id]", {
      itemId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Item updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid Item ID");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();

    const deleteResult = await db.collection("items").deleteOne({ _id: new ObjectId(id) });

    if (deleteResult.deletedCount === 0) {
      throw new NotFoundError("Item not found");
    }

    logger.info("Item deleted", "DELETE /api/items/[id]", {
      itemId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Item deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);
