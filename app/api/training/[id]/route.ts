import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { uploadFileToS3 } from "@/lib/s3tr";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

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

    return NextResponse.json({ success: true, data: training }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS", "CUSTOMER"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    try {
      const { id } = await params;
      
      if (!validateObjectId(id)) {
        throw new ValidationError("Invalid training ID format. Please provide a valid training ID.");
      }

      const formData = await req.formData();
      const title = formData.get("title") as string;
      const description = formData.get("description") as string;
      const type = formData.get("type") as string;
      const file = formData.get("file") as File;

      // Comprehensive validation
      const errors: string[] = [];

      // Validate title
      if (!title || typeof title !== 'string') {
        errors.push("Title is required");
      } else {
        const trimmedTitle = title.trim();
        if (trimmedTitle.length === 0) {
          errors.push("Title cannot be empty");
        } else if (trimmedTitle.length > 200) {
          errors.push(`Title must be less than 200 characters (current: ${trimmedTitle.length})`);
        }
      }

      // Validate description
      if (!description || typeof description !== 'string') {
        errors.push("Description is required");
      } else {
        const trimmedDescription = description.trim();
        if (trimmedDescription.length === 0) {
          errors.push("Description cannot be empty");
        } else if (trimmedDescription.length > 2000) {
          errors.push(`Description must be less than 2000 characters (current: ${trimmedDescription.length})`);
        }
      }

      // Validate type
      const validTypes = ["audio", "pdf", "video", "text"];
      if (!type || typeof type !== 'string') {
        errors.push("Training type is required");
      } else if (!validTypes.includes(type)) {
        errors.push(`Invalid training type. Must be one of: ${validTypes.join(', ')}`);
      }

      // Validate file if provided
      if (file && file.size > 0) {
        const maxSize = 100 * 1024 * 1024; // 100MB
        if (file.size > maxSize) {
          const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
          errors.push(`File size (${fileSizeMB} MB) exceeds maximum allowed size of 100 MB`);
        }
      }

      if (errors.length > 0) {
        throw new ValidationError(
          `Validation failed: ${errors.join('. ')}`,
          errors
        );
      }

      const client = await clientPromise;
      const db = client.db();

      // Check if training exists
      const existingTraining = await db.collection("trainings").findOne({ _id: new ObjectId(id) });
      if (!existingTraining) {
        throw new NotFoundError(`Training with ID ${id} not found. It may have been deleted.`);
      }

      let fileUrl: string | undefined;
      if (file && file.size > 0) {
        try {
          const buffer = Buffer.from(await file.arrayBuffer());
          fileUrl = await uploadFileToS3(buffer, file.name, file.type);
        } catch (uploadError: any) {
          throw new ValidationError(
            `Failed to upload file: ${uploadError.message || "Unknown error"}. Please try again.`
          );
        }
      }

      const updateData: any = {
        title: title.trim(),
        description: description.trim(),
        type,
        updatedAt: new Date(),
      };

      if (fileUrl) {
        updateData.fileUrl = fileUrl;
        updateData.uploadStatus = "completed";
        updateData.uploadProgress = 100;
      }

      const result = await db.collection("trainings").updateOne(
        { _id: new ObjectId(id) },
        { $set: updateData }
      );

      if (result.matchedCount === 0) {
        throw new NotFoundError(`Training with ID ${id} not found. It may have been deleted.`);
      }

      logger.info("Training updated successfully", "PUT /api/training/[id]", {
        trainingId: id,
        userId: session?.user?.id,
      });

      return NextResponse.json({ 
        success: true, 
        message: "Training updated successfully",
        data: await db.collection("trainings").findOne({ _id: new ObjectId(id) })
      }, { status: 200 });
    } catch (error: any) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      
      logger.error("Training update failed", "PUT /api/training/[id]", error, {
        userId: session?.user?.id,
      });
      
      throw new ValidationError(
        `Failed to update training: ${error.message || "Unknown error occurred"}. Please check all fields and try again.`
      );
    }
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    try {
      const { id } = await params;
      
      if (!validateObjectId(id)) {
        throw new ValidationError("Invalid training ID format. Please provide a valid training ID.");
      }

      const client = await clientPromise;
      const db = client.db();
      
      // Check if training exists before attempting deletion
      const training = await db.collection("trainings").findOne({ _id: new ObjectId(id) });
      if (!training) {
        throw new NotFoundError(`Training with ID ${id} not found. It may have already been deleted.`);
      }

      // Attempt to delete associated file if it exists
      try {
        if (training.fileUrl) {
          // If using GridFS, extract file ID and delete
          if (training.fileUrl.includes('/api/uploads/gridfs/')) {
            const fileId = training.fileUrl.split('/').pop();
            if (fileId) {
              const { deleteFileFromGridFS } = await import('@/lib/gridfs-storage');
              await deleteFileFromGridFS(fileId);
            }
          }
          // Note: Local files and S3 files are handled differently
          // S3 files would need S3 delete, local files can be deleted from filesystem
        }
      } catch (fileError) {
        // Log but don't fail deletion if file cleanup fails
        logger.error("Failed to delete training file", "DELETE /api/training/[id]", fileError);
      }

      const result = await db.collection("trainings").deleteOne({ _id: new ObjectId(id) });

      if (result.deletedCount === 0) {
        throw new NotFoundError(`Training with ID ${id} not found. It may have already been deleted.`);
      }

      logger.info("Training deleted successfully", "DELETE /api/training/[id]", {
        trainingId: id,
        userId: session?.user?.id,
        title: training.title,
      });

      return NextResponse.json({ 
        success: true, 
        message: `Training "${training.title}" deleted successfully` 
      }, { status: 200 });
    } catch (error: any) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      
      logger.error("Training deletion failed", "DELETE /api/training/[id]", error, {
        userId: session?.user?.id,
      });
      
      throw new ValidationError(
        `Failed to delete training: ${error.message || "Unknown error occurred"}. Please try again.`
      );
    }
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS"] }
);
