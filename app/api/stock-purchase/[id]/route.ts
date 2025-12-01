import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { PurchaseSchema } from "@/models/Stock";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid purchase ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const purchase = await db.collection("stock_purchases").findOne({ _id: new ObjectId(id) });

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    return NextResponse.json({ success: true, data: purchase }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid purchase ID");
    }

    const body = await req.json();

    // Convert Date object to string if necessary
    if (body.purchaseDate instanceof Date) {
      body.purchaseDate = body.purchaseDate.toISOString();
    }

    const parsed = PurchaseSchema.partial().parse(body);

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_purchases").updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...parsed, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Purchase not found");
    }

    logger.info("Stock purchase updated", "PUT /api/stock-purchase/[id]", {
      purchaseId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Purchase updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid purchase ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("stock_purchases").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Purchase not found");
    }

    logger.info("Stock purchase deleted", "DELETE /api/stock-purchase/[id]", {
      purchaseId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Purchase deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "STOCK_MANAGER", "FINANCE"] }
);
  