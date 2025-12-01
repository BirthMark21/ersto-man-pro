/**
 * Local file storage utility
 * Stores files in the public/uploads directory
 */

import { writeFile, mkdir, access } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

// Use absolute path from project root
const getUploadDir = () => {
  if (process.env.UPLOAD_DIR) {
    return process.env.UPLOAD_DIR;
  }
  // In Next.js, we need to use process.cwd() to get the project root
  return join(process.cwd(), 'public', 'uploads');
};

const UPLOAD_DIR = getUploadDir();
const TRAININGS_DIR = join(UPLOAD_DIR, 'trainings');

/**
 * Ensure upload directory exists
 */
async function ensureUploadDir(): Promise<void> {
  try {
    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true });
    }
    if (!existsSync(TRAININGS_DIR)) {
      await mkdir(TRAININGS_DIR, { recursive: true });
    }
  } catch (error) {
    console.error('Error creating upload directory:', error);
    throw new Error('Failed to create upload directory');
  }
}

/**
 * Upload file to local storage
 */
export async function uploadFileLocally(
  buffer: Buffer,
  fileName: string,
  contentType: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  try {
    // Ensure directory exists
    await ensureUploadDir();

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFileName = `${timestamp}-${sanitizedFileName}`;
    const filePath = join(TRAININGS_DIR, uniqueFileName);

    // Public URL path (served via API route)
    const publicPath = `/api/uploads/trainings/${uniqueFileName}`;

    // Write file with progress simulation
    if (onProgress) {
      onProgress(10); // Start
    }

    // For small files, write directly
    if (buffer.length < 5 * 1024 * 1024) { // Less than 5MB
      await writeFile(filePath, buffer);
      if (onProgress) {
        onProgress(100);
      }
      return publicPath;
    } else {
      // For larger files, use stream with progress
      const fs = require('fs');
      const writeStream = fs.createWriteStream(filePath);
      
      return new Promise<string>((resolve, reject) => {
        let written = 0;
        const chunkSize = Math.floor(buffer.length / 20); // 20 chunks
        
        const writeChunk = () => {
          if (written >= buffer.length) {
            writeStream.end();
            return;
          }

          const end = Math.min(written + chunkSize, buffer.length);
          const chunk = buffer.slice(written, end);
          const canContinue = writeStream.write(chunk);
          written = end;

          if (onProgress) {
            const progress = 10 + (written / buffer.length) * 90;
            onProgress(progress);
          }

          if (canContinue && written < buffer.length) {
            setImmediate(writeChunk);
          } else if (written >= buffer.length) {
            writeStream.end();
          } else {
            writeStream.once('drain', writeChunk);
          }
        };

        writeStream.on('error', (error: Error) => {
          reject(error);
        });

        writeStream.on('finish', () => {
          if (onProgress) {
            onProgress(100);
          }
          resolve(publicPath);
        });

        writeChunk();
      });
    }
  } catch (error: any) {
    console.error('Error uploading file locally:', error);
    throw new Error(`Failed to upload file: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Get the full file path for a stored file
 */
export function getFilePath(fileName: string): string {
  return join(TRAININGS_DIR, fileName);
}

/**
 * Check if file exists
 */
export async function fileExists(fileName: string): Promise<boolean> {
  try {
    const filePath = getFilePath(fileName);
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

