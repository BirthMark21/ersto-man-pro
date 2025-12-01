import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { BlogSchema } from "@/models/Blogs";
import { uploadImage } from "@/utils/uploadImages";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { validateAndSanitize } from "@/lib/validation";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    const blogs = await db
      .collection("blogs")
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("blogs").countDocuments();
    
    return NextResponse.json({
      success: true,
      data: blogs,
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

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    let { title, content, category, tags, imageBase64, publishedAt, isActive } = body;

    // Validate input using Zod schema
    const validationResult = validateAndSanitize(
      BlogSchema.omit({ Image: true }),
      { title, content, category, tags, publishedAt, isActive }
    );
    
    if (!validationResult.success) {
      throw new ValidationError("Invalid blog data", validationResult.errors);
    }

    // Upload image if provided
    let imageUrl: string | undefined;
    if (imageBase64 && typeof imageBase64 === 'string') {
      imageUrl = await uploadImage(imageBase64);
    }

    const client = await clientPromise;
    const db = client.db();
    const newBlog = {
      ...validationResult.data,
      Image: imageUrl,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    const result = await db.collection("blogs").insertOne(newBlog);

    logger.info("Blog created", "POST /api/blog", {
      blogId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, data: { _id: result.insertedId, ...newBlog } }, { status: 201 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);
