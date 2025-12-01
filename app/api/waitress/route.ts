import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { ShiftType, Waitress } from "@/models/Waitress";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

const COLLECTION_NAME = "waitresses";

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    const waitresses = await db
      .collection<Waitress>(COLLECTION_NAME)
      .find({})
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection(COLLECTION_NAME).countDocuments();

    // Return array directly for backward compatibility with frontend
    return NextResponse.json(waitresses, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FB", "KITCHEN", "POS"] } // Allow KITCHEN and POS to read waitresses for order management
);

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    const { name, phone, shift, isActive } = body;

    if (!name || !phone || !shift) {
      throw new ValidationError("Missing required fields: name, phone, and shift are required");
    }

    const newWaitress: Waitress = {
      _id: new ObjectId(),
      name,
      phone,
      shift,
      isActive: isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection(COLLECTION_NAME).insertOne(newWaitress);

    logger.info("Waitress created", "POST /api/waitress", {
      waitressId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({ message: "Waitress added successfully", id: result.insertedId }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "FB"] }
);
