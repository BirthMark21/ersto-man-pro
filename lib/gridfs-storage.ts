/**
 * MongoDB GridFS storage utility
 * Stores files in MongoDB GridFS - works in all deployment environments
 */

import { GridFSBucket, ObjectId } from 'mongodb';
import clientPromise from './mongodb';

/**
 * Upload file to MongoDB GridFS
 */
export async function uploadFileToGridFS(
  buffer: Buffer,
  fileName: string,
  contentType: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  try {
    const client = await clientPromise;
    const db = client.db();
    
    // Create GridFS bucket
    const bucket = new GridFSBucket(db, {
      bucketName: 'trainings'
    });

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFileName = `${timestamp}-${sanitizedFileName}`;

    // Create upload stream
    const uploadStream = bucket.openUploadStream(uniqueFileName, {
      contentType: contentType,
      metadata: {
        originalName: fileName,
        uploadedAt: new Date(),
      }
    });

    // Write buffer to stream with progress tracking
    return new Promise((resolve, reject) => {
      let uploadedBytes = 0;
      const totalBytes = buffer.length;
      const chunkSize = Math.max(1024 * 1024, Math.floor(totalBytes / 20)); // 1MB or 20 chunks

      uploadStream.on('error', (error) => {
        console.error('GridFS upload error:', error);
        reject(new Error(`Failed to upload file: ${error.message}`));
      });

      uploadStream.on('finish', () => {
        if (onProgress) {
          onProgress(100);
        }
        // Return the file ID as URL path
        const fileId = uploadStream.id.toString();
        const fileUrl = `/api/uploads/gridfs/${fileId}`;
        resolve(fileUrl);
      });

      // Initial progress
      if (onProgress) {
        onProgress(5);
      }

      // Write buffer in chunks for better progress tracking
      const writeChunk = (offset: number) => {
        if (offset >= totalBytes) {
          uploadStream.end();
          return;
        }

        const end = Math.min(offset + chunkSize, totalBytes);
        const chunk = buffer.slice(offset, end);
        const canContinue = uploadStream.write(chunk);
        uploadedBytes = end;

        // Update progress
        if (onProgress) {
          const progress = Math.min(95, 5 + (uploadedBytes / totalBytes) * 90);
          onProgress(progress);
        }

        if (canContinue && offset < totalBytes) {
          setImmediate(() => writeChunk(end));
        } else if (offset >= totalBytes) {
          uploadStream.end();
        }
      };

      // Start writing
      writeChunk(0);
    });
  } catch (error: any) {
    console.error('Error uploading to GridFS:', error);
    throw new Error(`Failed to upload file to GridFS: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Get file from GridFS
 */
export async function getFileFromGridFS(fileId: string): Promise<{ stream: NodeJS.ReadableStream; contentType: string; filename: string } | null> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const bucket = new GridFSBucket(db, { bucketName: 'trainings' });

    // Validate ObjectId
    if (!ObjectId.isValid(fileId)) {
      return null;
    }

    const id = new ObjectId(fileId);
    
    // Check if file exists
    const files = await bucket.find({ _id: id }).toArray();
    if (files.length === 0) {
      return null;
    }

    const file = files[0];
    const downloadStream = bucket.openDownloadStream(id);

    return {
      stream: downloadStream,
      contentType: file.contentType || 'application/octet-stream',
      filename: file.filename || 'file'
    };
  } catch (error) {
    console.error('Error getting file from GridFS:', error);
    return null;
  }
}

/**
 * Delete file from GridFS
 */
export async function deleteFileFromGridFS(fileId: string): Promise<boolean> {
  try {
    const client = await clientPromise;
    const db = client.db();
    const bucket = new GridFSBucket(db, { bucketName: 'trainings' });

    if (!ObjectId.isValid(fileId)) {
      return false;
    }

    const id = new ObjectId(fileId);
    await bucket.delete(id);
    return true;
  } catch (error) {
    console.error('Error deleting file from GridFS:', error);
    return false;
  }
}

