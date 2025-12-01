import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { FeedbackSchema } from "@/models/Feedback";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { validateAndSanitize } from "@/lib/validation";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const POST = createPostRoute(
  async (req: NextRequest) => {
    const body = await req.json();
    
    // Validate and sanitize
    const validationResult = validateAndSanitize(FeedbackSchema, body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid feedback data", validationResult.errors);
    }
    
    const dbClient = await clientPromise;
    const db = dbClient.db();
    
    const validatedFeedback = {
      ...validationResult.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("feedback").insertOne(validatedFeedback);

    logger.info("Feedback created", "POST /api/feedback", {
      feedbackId: result.insertedId,
    });

    return NextResponse.json(
      { success: true, feedbackId: result.insertedId },
      { status: 201 }
    );
  },
  { requireAuth: false } // Public route for customer feedback
);

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const dbClient = await clientPromise;
    const db = dbClient.db();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const visibility = searchParams.get("visibility"); // "PUBLIC" or "PRIVATE"

    const query: any = {};
    if (visibility === "PUBLIC") {
      query.visibility = "PUBLIC";
    }

    const feedback = await db
      .collection("feedback")
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    const total = await db.collection("feedback").countDocuments(query);

    return NextResponse.json({
      success: true,
      feedback,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] } // Only admin and marketing can view all feedback
);
