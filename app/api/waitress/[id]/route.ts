import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

const COLLECTION_NAME = "waitresses";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid waitress ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const waitress = await db.collection(COLLECTION_NAME).findOne({ _id: new ObjectId(id) });

    if (!waitress) {
      throw new NotFoundError("Waitress not found");
    }

    return NextResponse.json(waitress, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB", "KITCHEN", "POS"] } // Allow KITCHEN and POS to read waitresses
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid waitress ID");
    }

    const body = await req.json();
    const updateData = {
      ...body,
      updatedAt: new Date(),
    };

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection(COLLECTION_NAME).updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Waitress not found");
    }

    logger.info("Waitress updated", "PUT /api/waitress/[id]", {
      waitressId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ message: "Waitress updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid waitress ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection(COLLECTION_NAME).deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Waitress not found");
    }

    logger.info("Waitress deleted", "DELETE /api/waitress/[id]", {
      waitressId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ message: "Waitress deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);
