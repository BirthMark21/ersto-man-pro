/**
 * Input validation and sanitization utilities
 */

import { z } from 'zod';

/**
 * Sanitize string input to prevent XSS attacks
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  // Remove null bytes and trim
  let sanitized = input.replace(/\0/g, '').trim();
  
  // Remove HTML tags and dangerous characters
  sanitized = sanitized
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/[<>]/g, '') // Remove remaining angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .replace(/&[#\w]+;/g, '') // Remove HTML entities (basic)
    .trim();
  
  return sanitized;
}

/**
 * Sanitize object recursively
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized = { ...obj };
  
  for (const key in sanitized) {
    // Skip Date objects - they should not be sanitized
    if (sanitized[key] instanceof Date) {
      continue;
    }
    
    if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitizeString(sanitized[key]) as any;
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null && !Array.isArray(sanitized[key])) {
      sanitized[key] = sanitizeObject(sanitized[key]) as any;
    } else if (Array.isArray(sanitized[key])) {
      sanitized[key] = sanitized[key].map((item: any) =>
        typeof item === 'string' ? sanitizeString(item) : typeof item === 'object' && !(item instanceof Date) ? sanitizeObject(item) : item
      ) as any;
    }
  }
  
  return sanitized;
}

/**
 * Validate and sanitize MongoDB ObjectId
 */
import { ObjectId } from 'mongodb';

export function validateObjectId(id: string | undefined | null): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }
  
  // Use MongoDB's built-in validation for reliability
  return ObjectId.isValid(id);
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
}

/**
 * Sanitize and validate number input
 */
export function sanitizeNumber(input: any): number | null {
  if (typeof input === 'number' && !isNaN(input) && isFinite(input)) {
    return input;
  }
  
  if (typeof input === 'string') {
    const parsed = parseFloat(input);
    if (!isNaN(parsed) && isFinite(parsed)) {
      return parsed;
    }
  }
  
  return null;
}

/**
 * Validate request body with Zod schema and sanitize
 */
export function validateAndSanitize<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: z.ZodError } {
  try {
    // First sanitize if it's an object
    let sanitizedData = data;
    if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
      sanitizedData = sanitizeObject(data as Record<string, any>);
    }
    
    // Then validate with Zod
    const result = schema.safeParse(sanitizedData);
    
    if (result.success) {
      return { success: true, data: result.data };
    } else {
      return { success: false, errors: result.error };
    }
  } catch (error) {
    const zodError = error instanceof z.ZodError 
      ? error 
      : new z.ZodError([{ code: 'custom', path: [], message: 'Validation failed' }]);
    return { success: false, errors: zodError };
  }
}

/**
 * Sanitize file name to prevent path traversal
 */
export function sanitizeFileName(fileName: string): string {
  // Remove path separators and dangerous characters
  return fileName
    .replace(/[\/\\]/g, '')
    .replace(/\.\./g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 255); // Limit length
}

