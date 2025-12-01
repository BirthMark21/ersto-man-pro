import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    const contentCollection = db.collection("contents");

    const { searchParams } = new URL(req.url);
    const limit = Number.parseInt(searchParams.get("limit") || "10");
    const page = Number.parseInt(searchParams.get("page") || "1");
    const skip = (page - 1) * limit;

    const contents = await contentCollection
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await contentCollection.countDocuments();

    return NextResponse.json({
      success: true,
      data: contents,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const client = await clientPromise;
    const db = client.db();
    const contentCollection = db.collection("contents");

    const contentData = await req.json();
    
    if (!contentData.scheduleTime) {
      throw new ValidationError("scheduleTime is required");
    }

    const newContent = {
      ...contentData,
      scheduleTime: new Date(contentData.scheduleTime),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await contentCollection.insertOne(newContent);

    logger.info("Content created", "POST /api/contents", {
      contentId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, id: result.insertedId }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);