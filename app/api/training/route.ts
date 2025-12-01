import { NextRequest, NextResponse } from "next/server";
import { Training } from "@/models/Training";
import clientPromise from "@/lib/mongodb";
import { uploadFileToS3 } from "@/lib/s3tr";
import { ObjectId } from "mongodb";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { rateLimitConfigs } from "@/lib/rate-limiter";
import { ValidationError, InternalServerError, DatabaseError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

// Validation constants
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;
const VALID_TYPES = ["audio", "pdf", "video", "text"] as const;
const VALID_FILE_EXTENSIONS = {
  video: ["mp4", "webm", "mov", "avi"],
  audio: ["mp3", "wav", "ogg", "m4a"],
  pdf: ["pdf"],
  text: ["txt", "md", "doc", "docx"],
};

// Validate file type matches training type
function validateFileType(file: File, trainingType: string): { valid: boolean; error?: string } {
  const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
  const allowedExtensions = VALID_FILE_EXTENSIONS[trainingType as keyof typeof VALID_FILE_EXTENSIONS] || [];
  
  if (!allowedExtensions.includes(fileExtension)) {
    return {
      valid: false,
      error: `Invalid file type for ${trainingType} training. Allowed extensions: ${allowedExtensions.join(', ')}`
    };
  }
  
  // Also check MIME type
  const validMimeTypes: Record<string, string[]> = {
    video: ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"],
    audio: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/mp4"],
    pdf: ["application/pdf"],
    text: ["text/plain", "text/markdown", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  };
  
  const allowedMimeTypes = validMimeTypes[trainingType] || [];
  if (allowedMimeTypes.length > 0 && !allowedMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file format. Expected ${trainingType} file but got ${file.type || 'unknown type'}`
    };
  }
  
  return { valid: true };
}

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    try {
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
        } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
          errors.push(`Title must be less than ${MAX_TITLE_LENGTH} characters (current: ${trimmedTitle.length})`);
        }
      }

      // Validate description
      if (!description || typeof description !== 'string') {
        errors.push("Description is required");
      } else {
        const trimmedDescription = description.trim();
        if (trimmedDescription.length === 0) {
          errors.push("Description cannot be empty");
        } else if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
          errors.push(`Description must be less than ${MAX_DESCRIPTION_LENGTH} characters (current: ${trimmedDescription.length})`);
        }
      }

      // Validate type
      if (!type || typeof type !== 'string') {
        errors.push("Training type is required");
      } else if (!VALID_TYPES.includes(type as any)) {
        errors.push(`Invalid training type. Must be one of: ${VALID_TYPES.join(', ')}`);
      }

      // Validate file
      if (!file || !(file instanceof File)) {
        errors.push("File is required");
      } else {
        if (file.size === 0) {
          errors.push("File cannot be empty");
        } else if (file.size > MAX_FILE_SIZE) {
          const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
          const maxSizeMB = (MAX_FILE_SIZE / 1024 / 1024).toFixed(0);
          errors.push(`File size (${fileSizeMB} MB) exceeds maximum allowed size of ${maxSizeMB} MB`);
        }

        // Validate file type matches training type
        if (type && VALID_TYPES.includes(type as any)) {
          const fileTypeValidation = validateFileType(file, type);
          if (!fileTypeValidation.valid) {
            errors.push(fileTypeValidation.error || "File type does not match training type");
          }
        }
      }

      // If validation errors, throw with detailed message
      if (errors.length > 0) {
        throw new ValidationError(
          `Validation failed: ${errors.join('. ')}`,
          errors
        );
      }

      // All validations passed, proceed with creation
      let client;
      try {
        client = await clientPromise;
      } catch (dbError: any) {
        // Handle database connection errors specifically
        if (dbError.message?.includes("MongoDB connection failed") || 
            dbError.message?.includes("ECONNRESET") ||
            dbError.message?.includes("MongoServerSelectionError")) {
          throw new ValidationError(
            "Database connection failed. Please check your MongoDB connection. The server may be restarting or your IP address may need to be whitelisted in MongoDB Atlas."
          );
        }
        throw dbError;
      }
      
      const db = client.db();

    const trainingDoc = {
      title: title.trim(),
      description: description.trim(),
      type,
      uploadStatus: "pending",
      uploadProgress: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    // Insert training document first
    const result = await db.collection("trainings").insertOne(trainingDoc);
    const trainingId = result.insertedId;
    const training = { ...trainingDoc, _id: trainingId };

    let fileUrl: string | null = null;

    try {
      // Upload file (will use S3 if configured, otherwise local storage)
      const buffer = Buffer.from(await file.arrayBuffer());
      
      // Update status to uploading
      await db.collection("trainings").updateOne(
        { _id: trainingId },
        { $set: { uploadStatus: "uploading", uploadProgress: 0 } }
      );

      fileUrl = await uploadFileToS3(buffer, file.name, file.type, async (progress) => {
        // Update progress in database
        await db.collection("trainings").updateOne(
          { _id: trainingId },
          { $set: { uploadStatus: "uploading", uploadProgress: progress } }
        );
      });

      // Update with completed status and file URL
      await db.collection("trainings").updateOne(
        { _id: trainingId },
        { $set: { fileUrl, uploadStatus: "completed", uploadProgress: 100 } }
      );

      logger.info("Training created successfully", "POST /api/training", {
        trainingId: trainingId,
        userId: session?.user?.id,
        fileUrl,
      });

      const updatedTraining = await db.collection("trainings").findOne({ _id: trainingId });

      return NextResponse.json(
        { 
          success: true,
          message: "Training created successfully", 
          data: updatedTraining 
        }, 
        { status: 201 }
      );
    } catch (error: any) {
      // Clean up: Delete the training document if file upload failed
      try {
        await db.collection("trainings").deleteOne({ _id: trainingId });
      } catch (deleteError) {
        // If delete fails, at least mark it as failed
        await db.collection("trainings").updateOne(
          { _id: trainingId },
          { $set: { uploadStatus: "failed", uploadProgress: 0 } }
        );
      }

      logger.error("Training creation failed", "POST /api/training", error, {
        trainingId: trainingId,
        userId: session?.user?.id,
      });

      // Provide informative error messages
      if (error instanceof ValidationError) {
        throw error; // Re-throw validation errors as-is
      }

      // Handle database connection errors
      if (error.message?.includes("MongoDB connection failed") || 
          error.message?.includes("ECONNRESET") ||
          error.message?.includes("MongoServerSelectionError") ||
          error.message?.includes("IP whitelist")) {
        throw new DatabaseError(
          "Database connection failed. Please check your MongoDB connection. Your IP address may need to be whitelisted in MongoDB Atlas, or the database server may be temporarily unavailable. Please contact your administrator or try again later."
        );
      }

      // Handle specific error types
      if (error.message?.includes("S3") || error.message?.includes("GridFS") || error.message?.includes("storage")) {
        throw new ValidationError(
          `File upload failed: ${error.message}. Please check your storage configuration or try again later.`
        );
      }

      if (error.message?.includes("connection") || error.message?.includes("timeout")) {
        throw new InternalServerError(
          `Connection error: ${error.message}. Please check your internet connection and try again.`
        );
      }

      // Generic error with helpful message
      throw new ValidationError(
        `Failed to create training: ${error.message || "Unknown error occurred"}. Please check all fields and try again.`
      );
    }
    } catch (error: any) {
      // Handle validation errors before database operations
      if (error instanceof ValidationError || error instanceof DatabaseError || error instanceof InternalServerError) {
        throw error;
      }
      
      logger.error("Training creation error", "POST /api/training", error, {
        userId: session?.user?.id,
      });
      
      // Check if it's a database connection error
      if (error.message?.includes("MongoDB") || error.message?.includes("ECONNRESET")) {
        throw new DatabaseError(
          "Database connection failed. Please check your MongoDB connection and try again."
        );
      }
      
      throw new ValidationError(
        `Failed to create training: ${error.message || "Unknown error occurred"}. Please check all fields and try again.`
      );
    }
  },
  {
    allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS"],
    rateLimit: rateLimitConfigs.upload,
  }
);

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    const trainings = await db
      .collection("trainings")
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection("trainings").countDocuments();

    return NextResponse.json({
      success: true,
      data: trainings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "FB", "MARKETING", "FINANCE", "STOCK_MANAGER", "POS", "CUSTOMER"] }
);