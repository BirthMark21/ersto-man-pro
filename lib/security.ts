/**
 * Security utilities and middleware
 */

import { NextRequest, NextResponse } from "next/server";
import { logger } from "./logger";

/**
 * Sanitize error messages to prevent information leakage
 */
export function sanitizeError(error: unknown, context?: string): {
  message: string;
  code?: string;
  details?: any;
} {
  const isDevelopment = process.env.NODE_ENV === "development";
  
  if (error instanceof Error) {
    // In production, don't expose internal error details
    if (!isDevelopment) {
      // Remove sensitive information from error messages
      let message = error.message
        .replace(/password/gi, "***")
        .replace(/token/gi, "***")
        .replace(/secret/gi, "***")
        .replace(/key/gi, "***")
        .replace(/ObjectId\([^)]+\)/g, "ObjectId(***)")
        .replace(/[a-f0-9]{24}/g, "***"); // MongoDB ObjectIds
      
      // Generic messages for common errors
      if (message.includes("not found")) {
        message = "Resource not found";
      } else if (message.includes("unauthorized") || message.includes("forbidden")) {
        message = "Access denied";
      } else if (message.includes("validation")) {
        message = "Invalid input provided";
      } else {
        message = "An error occurred processing your request";
      }
      
      return {
        message,
        code: error.name,
      };
    }
    
    // In development, show full error
    return {
      message: error.message,
      code: error.name,
      details: error.stack,
    };
  }
  
  return {
    message: "An unexpected error occurred",
    code: "UNKNOWN_ERROR",
  };
}

/**
 * Validate request size
 */
const MAX_REQUEST_SIZE = 10 * 1024 * 1024; // 10MB

export function validateRequestSize(req: NextRequest): NextResponse | null {
  const contentLength = req.headers.get("content-length");
  
  if (contentLength) {
    const size = parseInt(contentLength, 10);
    
    if (size > MAX_REQUEST_SIZE) {
      logger.warn("Request size exceeded", "validateRequestSize", {
        size,
        maxSize: MAX_REQUEST_SIZE,
        path: req.nextUrl.pathname,
      });
      
      return NextResponse.json(
        {
          success: false,
          error: "Request payload too large",
          code: "PAYLOAD_TOO_LARGE",
          maxSize: MAX_REQUEST_SIZE,
        },
        { status: 413 }
      );
    }
  }
  
  return null;
}

/**
 * CORS configuration
 */
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [
  "http://localhost:3000",
  "http://localhost:3001",
];

export function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Max-Age": "86400", // 24 hours
  };
  
  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  } else if (process.env.NODE_ENV === "development") {
    // Allow all origins in development
    headers["Access-Control-Allow-Origin"] = origin || "*";
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  
  return headers;
}

/**
 * Handle CORS preflight requests
 */
export function handleCORS(req: NextRequest): NextResponse | null {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    const headers = getCorsHeaders(origin);
    
    return new NextResponse(null, {
      status: 200,
      headers,
    });
  }
  
  return null;
}

/**
 * Security headers middleware
 */
export function getSecurityHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
  };
  
  // HTTPS enforcement in production
  if (process.env.NODE_ENV === "production") {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload";
  }
  
  return headers;
}

/**
 * Apply all security middleware
 */
export function applySecurityMiddleware(req: NextRequest): NextResponse | null {
  // Handle CORS
  const corsResponse = handleCORS(req);
  if (corsResponse) return corsResponse;
  
  // Validate request size
  const sizeResponse = validateRequestSize(req);
  if (sizeResponse) return sizeResponse;
  
  return null;
}

