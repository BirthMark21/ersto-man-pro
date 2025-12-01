import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid content ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const content = await db.collection("contents").findOne({ _id: new ObjectId(id) });

    if (!content) {
      throw new NotFoundError("Content not found");
    }

    return NextResponse.json({ success: true, data: content }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid content ID");
    }

    const body = await req.json();
    const updateData = {
      ...body,
      updatedAt: new Date(),
    };

    // Handle scheduleTime if provided
    if (body.scheduleTime) {
      updateData.scheduleTime = new Date(body.scheduleTime);
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("contents").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Content not found");
    }

    const updatedContent = await db.collection("contents").findOne({ _id: new ObjectId(id) });

    logger.info("Content updated", "PUT /api/contents/[id]", {
      contentId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, data: updatedContent }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid content ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("contents").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Content not found");
    }

    logger.info("Content deleted", "DELETE /api/contents/[id]", {
      contentId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Content deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);
