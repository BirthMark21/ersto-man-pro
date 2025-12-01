import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { FeedbackSchema } from "@/models/Feedback";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid feedback ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const feedback = await db.collection("feedback").findOne({ _id: new ObjectId(id) });

    if (!feedback) {
      throw new NotFoundError("Feedback not found");
    }

    return NextResponse.json({ success: true, data: feedback }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid feedback ID");
    }

    const body = await req.json();
    const validatedFeedback = FeedbackSchema.omit({ _id: true }).parse(body);

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("feedback").updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...validatedFeedback, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Feedback not found");
    }

    logger.info("Feedback updated", "PUT /api/feedback/[id]", {
      feedbackId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Feedback updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid feedback ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("feedback").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Feedback not found");
    }

    logger.info("Feedback deleted", "DELETE /api/feedback/[id]", {
      feedbackId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Feedback deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);
