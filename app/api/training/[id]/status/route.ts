import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createGetRoute, createApiRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid training ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const training = await db.collection("trainings").findOne({ _id: new ObjectId(id) });

    if (!training) {
      throw new NotFoundError("Training not found");
    }

    return NextResponse.json(
      { 
        success: true,
        uploadStatus: training.uploadStatus, 
        uploadProgress: training.uploadProgress 
      },
      { status: 200 }
    );
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS", "CUSTOMER"] }
);

export const PATCH = createApiRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;
    
    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid training ID");
    }

    const body = await req.json();
    const { uploadStatus, uploadProgress } = body;

    if (!uploadStatus || !["pending", "uploading", "completed", "failed"].includes(uploadStatus)) {
      throw new ValidationError("Invalid upload status");
    }

    const client = await clientPromise;
    const db = client.db();
    const result = await db.collection("trainings").updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          uploadStatus,
          uploadProgress: uploadProgress || 0,
          updatedAt: new Date()
        } 
      }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Training not found");
    }

    return NextResponse.json(
      { success: true, message: "Upload status updated" },
      { status: 200 }
    );
  },
  { method: "PATCH", allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS"] }
);