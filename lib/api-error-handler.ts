/**
 * Centralized API error handling
 */

import { NextResponse } from 'next/server';
import { logger } from './logger';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, public errors?: ZodError | any[]) {
    super(400, message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
    if (errors) {
      this.details = errors;
    }
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = 'Unauthorized') {
    super(401, message, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = 'Forbidden') {
    super(403, message, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found') {
    super(404, message, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ApiError {
  constructor(message: string) {
    super(409, message, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class InternalServerError extends ApiError {
  constructor(message: string = 'Internal server error', details?: any) {
    super(500, message, 'INTERNAL_ERROR', details);
    this.name = 'InternalServerError';
  }
}

export class DatabaseError extends ApiError {
  constructor(message: string = 'Database connection error', details?: any) {
    super(503, message, 'DATABASE_ERROR', details);
    this.name = 'DatabaseError';
  }
}

/**
 * Check if error is a MongoDB connection error
 */
function isMongoConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  
  const errorMessage = error.message || '';
  const errorName = error.name || '';
  
  return (
    errorName === 'MongoServerSelectionError' ||
    errorName === 'MongoNetworkError' ||
    errorName === 'MongoTimeoutError' ||
    errorMessage.includes('ECONNRESET') ||
    errorMessage.includes('ECONNREFUSED') ||
    errorMessage.includes('ENOTFOUND') ||
    errorMessage.includes('MongoDB connection failed') ||
    errorMessage.includes('connection timeout') ||
    errorMessage.includes('server selection timeout') ||
    errorMessage.includes('IP whitelist') ||
    errorMessage.includes('IP address is not whitelisted')
  );
}

/**
 * Handle errors in API routes
 */
export function handleApiError(error: unknown, context?: string): NextResponse {
  // Check for MongoDB connection errors first
  if (isMongoConnectionError(error)) {
    let userMessage = 'Database is currently unavailable. Please try again later.';
    
    // Provide more specific guidance based on error
    if (error instanceof Error) {
      if (error.message.includes('ECONNRESET') || error.message.includes('IP whitelist')) {
        userMessage = 'Database connection failed. Your IP address may need to be whitelisted in MongoDB Atlas, or the database server may be temporarily unavailable.';
      } else if (error.message.includes('timeout')) {
        userMessage = 'Database connection timeout. The database server may be slow or unavailable. Please try again.';
      } else if (error.message.includes('ECONNREFUSED')) {
        userMessage = 'Cannot connect to database. Please check if MongoDB is running and your connection string is correct.';
      }
    }
    
    const dbError = new DatabaseError(
      userMessage,
      process.env.NODE_ENV === 'development' && error instanceof Error
        ? { originalError: error.message }
        : undefined
    );
    
    logger.error('Database connection error', context, error instanceof Error ? error : new Error(String(error)));
    
    return NextResponse.json(
      {
        success: false,
        error: dbError.message,
        code: dbError.code,
        ...(process.env.NODE_ENV === 'development' && dbError.details ? { details: dbError.details } : {}),
      },
      { status: dbError.statusCode }
    );
  }

  // Log the error
  if (error instanceof ApiError) {
    logger.error(error.message, context, error, {
      statusCode: error.statusCode,
      code: error.code,
      details: error.details,
    });
  } else if (error instanceof Error) {
    logger.error('Unexpected error occurred', context, error);
  } else {
    logger.error('Unknown error occurred', context, new Error(String(error)));
  }

  // Return appropriate response
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        code: error.code,
        ...(process.env.NODE_ENV === 'development' && error.details ? { details: error.details } : {}),
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors: error.format(),
      },
      { status: 400 }
    );
  }

  // Generic error response (don't expose internal details in production)
  const isDevelopment = process.env.NODE_ENV === 'development';
  return NextResponse.json(
    {
      success: false,
      error: 'Internal server error',
      ...(isDevelopment && error instanceof Error
        ? { details: error.message, stack: error.stack }
        : {}),
    },
    { status: 500 }
  );
}

/**
 * Wrapper for API route handlers with error handling
 */
export function withErrorHandler<T extends any[]>(
  handler: (...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      return handleApiError(error, handler.name);
    }
  };
}

