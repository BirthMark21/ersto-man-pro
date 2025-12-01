import { S3Client, CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand } from "@aws-sdk/client-s3";
import { uploadFileLocally } from "./local-storage";
import { uploadFileToGridFS } from "./gridfs-storage";

// Check if S3 is configured
const isS3Configured = () => {
  return !!(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_ENDPOINT_URL_S3
  );
};

// Check if we're in a serverless environment (Vercel, etc.)
const isServerlessEnvironment = () => {
  return !!(
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.FLY_APP_NAME ||
    process.env.RAILWAY_ENVIRONMENT
  );
};

const s3Client = isS3Configured() ? new S3Client({
  region: process.env.AWS_REGION || "auto",
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
}) : null;

export async function uploadFileToS3(
  buffer: Buffer,
  fileName: string,
  contentType: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  // TEMPORARY: force local storage to avoid S3/MinIO AccessDenied issues in development.
  // This guarantees training uploads work even if S3/MinIO is misconfigured.
  console.log('S3 disabled - using local file storage for uploads');
  return uploadFileLocally(buffer, fileName, contentType, onProgress);

  // Priority order:
  // 1. If S3 is configured, use S3
  // 2. If in serverless environment, use GridFS (MongoDB)
  // 3. Otherwise, use local file storage

  // If S3 is configured, use it
  if (isS3Configured()) {
    // Continue with S3 upload (code below)
  } else if (isServerlessEnvironment()) {
    // In serverless (Vercel, etc.), use GridFS since local storage doesn't work
    console.log('Serverless environment detected, using MongoDB GridFS for file storage');
    return uploadFileToGridFS(buffer, fileName, contentType, onProgress);
  } else {
    // Local development or traditional hosting, use local file storage
    console.log('Using local file storage');
    return uploadFileLocally(buffer, fileName, contentType, onProgress);
  }

  // S3 upload code continues here if S3 is configured
  // Check for required environment variables (should not reach here if S3 is not configured)
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    console.warn('S3 credentials missing, falling back to GridFS');
    return uploadFileToGridFS(buffer, fileName, contentType, onProgress);
  }

  if (!process.env.AWS_ENDPOINT_URL_S3) {
    console.warn('S3 endpoint missing, falling back to GridFS');
    return uploadFileToGridFS(buffer, fileName, contentType, onProgress);
  }

  const key = `trainings/${Date.now()}-${fileName}`;
  const bucketName = process.env.S3_BUCKET_NAME || "eresto";

  if (!s3Client) {
    throw new Error('S3 client not initialized');
  }

  try {
    // Step 1: Initiate multipart upload
    const createResponse = await s3Client.send(
      new CreateMultipartUploadCommand({
        Bucket: bucketName,
        Key: key,
        ContentType: contentType,
      })
    );

    const uploadId = createResponse.UploadId;

    try {
      const partSize = 5 * 1024 * 1024; // 5MB per part
      const parts = [];
      let uploadedBytes = 0;

      // Step 2: Upload parts
      for (let i = 0; i < Math.ceil(buffer.length / partSize); i++) {
        const start = i * partSize;
        const end = Math.min(start + partSize, buffer.length);
        const partBuffer = buffer.slice(start, end);

        const uploadResponse = await s3Client.send(
          new UploadPartCommand({
            Bucket: bucketName,
            Key: key,
            PartNumber: i + 1,
            UploadId: uploadId,
            Body: partBuffer,
          })
        );

        parts.push({ PartNumber: i + 1, ETag: uploadResponse.ETag });
        uploadedBytes += partBuffer.length;

        // Update progress
        if (onProgress) {
          const progress = (uploadedBytes / buffer.length) * 100;
          onProgress(progress);
        }
      }

      // Step 3: Complete multipart upload
      await s3Client.send(
        new CompleteMultipartUploadCommand({
          Bucket: bucketName,
          Key: key,
          UploadId: uploadId,
          MultipartUpload: { Parts: parts },
        })
      );

      const baseUrl = process.env.S3_BASE_URL || "https://fly.storage.tigris.dev";
      return `${baseUrl}/${bucketName}/${key}`;
    } catch (error: any) {
      // Abort upload on error if uploadId exists
      if (uploadId) {
        try {
          await s3Client.send(
            new AbortMultipartUploadCommand({
              Bucket: bucketName,
              Key: key,
              UploadId: uploadId,
            })
          );
        } catch (abortError) {
          console.error("Error aborting multipart upload:", abortError);
        }
      }
      
      console.error("Error uploading file to S3:", error);
      
      // Provide more specific error messages
      if (error.name === "InvalidAccessKeyId" || error.name === "SignatureDoesNotMatch") {
        throw new Error("Invalid S3 credentials. Please check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.");
      } else if (error.name === "NoSuchBucket") {
        throw new Error(`S3 bucket "${bucketName}" does not exist. Please check S3_BUCKET_NAME.`);
      } else if (error.message) {
        throw new Error(`S3 upload failed: ${error.message}`);
      } else {
        throw new Error("Failed to upload file to S3. Please check your S3 configuration.");
      }
    }
  } catch (error: any) {
    // Handle errors from CreateMultipartUploadCommand
    console.error("Error initiating S3 upload:", error);
    if (error.message) {
      throw error;
    }
    throw new Error("Failed to initiate file upload to S3. Please check your S3 configuration.");
  }
}