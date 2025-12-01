/**
 * Rate Limiting Middleware
 * Prevents abuse and DDoS attacks
 */

import { NextRequest, NextResponse } from "next/server";
import { logger } from "./logger";

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

// In-memory store (use Redis in production)
const rateLimitStore: RateLimitStore = {};

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const key in rateLimitStore) {
    if (rateLimitStore[key].resetTime < now) {
      delete rateLimitStore[key];
    }
  }
}, 5 * 60 * 1000);

/**
 * Get client identifier for rate limiting
 */
function getClientId(req: NextRequest): string {
  // Try to get user ID from session first
  const userId = req.headers.get("x-user-id");
  if (userId) {
    return `user:${userId}`;
  }
  
  // Fall back to IP address
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0] : req.headers.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

/**
 * Rate limiting middleware
 */
export function rateLimit(config: RateLimitConfig) {
  return async (req: NextRequest): Promise<NextResponse | null> => {
    const clientId = getClientId(req);
    const now = Date.now();
    const key = `${clientId}:${req.nextUrl.pathname}`;
    
    // Get or create rate limit entry
    let entry = rateLimitStore[key];
    
    if (!entry || entry.resetTime < now) {
      // Create new entry or reset expired one
      entry = {
        count: 0,
        resetTime: now + config.windowMs,
      };
      rateLimitStore[key] = entry;
    }
    
    // Increment request count
    entry.count++;
    
    // Check if limit exceeded
    if (entry.count > config.maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      
      logger.warn("Rate limit exceeded", "rateLimit", {
        clientId,
        path: req.nextUrl.pathname,
        count: entry.count,
        max: config.maxRequests,
      });
      
      return NextResponse.json(
        {
          success: false,
          error: config.message || "Too many requests, please try again later",
          code: "RATE_LIMIT_EXCEEDED",
          retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": retryAfter.toString(),
            "X-RateLimit-Limit": config.maxRequests.toString(),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": new Date(entry.resetTime).toISOString(),
          },
        }
      );
    }
    
    // Add rate limit headers
    const remaining = Math.max(0, config.maxRequests - entry.count);
    const headers = new Headers();
    headers.set("X-RateLimit-Limit", config.maxRequests.toString());
    headers.set("X-RateLimit-Remaining", remaining.toString());
    headers.set("X-RateLimit-Reset", new Date(entry.resetTime).toISOString());
    
    return null; // Continue to next middleware
  };
}

/**
 * Predefined rate limit configurations
 */
export const rateLimitConfigs = {
  // Login attempts: 5 per 15 minutes
  login: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
    message: "Too many login attempts. Please try again in 15 minutes.",
  },
  
  // General API: 100 per minute
  api: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    message: "Too many requests. Please slow down.",
  },
  
  // File uploads: 10 per minute
  upload: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    message: "Too many file uploads. Please wait before uploading again.",
  },
  
  // Reports: 20 per hour
  reports: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 20,
    message: "Too many report requests. Please wait before generating another report.",
  },
  
  // Strict: 10 per minute (for sensitive operations)
  strict: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    message: "Rate limit exceeded for this operation.",
  },
};

/**
 * Wrapper for API routes with rate limiting
 */
export function withRateLimit<T extends any[]>(
  handler: (...args: T) => Promise<Response>,
  config: RateLimitConfig = rateLimitConfigs.api
) {
  return async (req: NextRequest, ...args: T): Promise<Response> => {
    const rateLimitResponse = await rateLimit(config)(req);
    
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
    
    return handler(req, ...args);
  };
}

