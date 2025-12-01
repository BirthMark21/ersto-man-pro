import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { BlogSchema } from "@/models/Blogs";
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
      throw new ValidationError("Invalid blog ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const blog = await db.collection("blogs").findOne({ _id: new ObjectId(id) });

    if (!blog) {
      throw new NotFoundError("Blog not found");
    }

    return NextResponse.json({ success: true, data: blog }, { status: 200 });
  },
  { requireAuth: false } // Public route
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid blog ID");
    }

    const body = await req.json();
    let { title, content, category, tags, imageBase64, publishedAt, isActive } = body;

    const parsed = BlogSchema.partial().omit({ Image: true }).safeParse({ title, content, category, tags, publishedAt, isActive });
    if (!parsed.success) {
      throw new ValidationError("Invalid blog data", parsed.error.errors);
    }

    let imageUrl: string | undefined;
    if (imageBase64 && typeof imageBase64 === 'string') {
      imageUrl = await uploadImage(imageBase64);
    }

    const client = await clientPromise;
    const db = client.db();
    const updateFields = {
      ...parsed.data,
      ...(imageUrl && { Image: imageUrl }),
      updatedAt: new Date(),
    };

    const result = await db.collection("blogs").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Blog not found");
    }

    logger.info("Blog updated", "PUT /api/blog/[id]", {
      blogId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Blog updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid blog ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("blogs").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Blog not found");
    }

    logger.info("Blog deleted", "DELETE /api/blog/[id]", {
      blogId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Blog deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "MARKETING"] }
);
