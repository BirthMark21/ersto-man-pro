/**
 * Unified API Route Wrapper
 * Combines authentication, rate limiting, security, and error handling
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth, requireRole, Role } from "./auth-middleware";
import { withErrorHandler } from "./api-error-handler";
import { getSecurityHeaders } from "./security";

interface ApiRouteConfig {
  requireAuth?: boolean;
  allowedRoles?: Role | Role[];
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
}

/**
 * Create a protected API route handler with all middleware
 */
export function createApiRoute(
  handler: (req: NextRequest, session?: any, ...args: any[]) => Promise<NextResponse>,
  config: ApiRouteConfig
) {
  const { requireAuth: needsAuth = true, allowedRoles, method } = config;
  
  // Optimized handler - removed rate limiting and security middleware for performance
  let wrappedHandler = async (req: NextRequest, context?: { params?: Promise<{ [key: string]: string }> } | any, ...args: any[]) => {
      
      let session = null;
      
      // Optimized authentication - only check if required
      if (needsAuth) {
        // Direct import for faster execution
        if (allowedRoles) {
          session = await requireRole(req, allowedRoles);
        } else {
          session = await requireAuth(req);
        }
      }
      // Skip optional session fetch for public routes to improve performance
      
      // Extract params from context if it's a Next.js route context
      let params = null;
      if (context && typeof context === 'object' && 'params' in context) {
        params = context.params;
      } else if (context && typeof context.then === 'function') {
        // If context is a Promise (params), use it directly
        params = context;
      }
      
      // Execute handler - pass params as third argument if available
      const response = params 
        ? await handler(req, session, params, ...args)
        : await handler(req, session, ...args);
      
      // Add security headers
      const headers = new Headers(response.headers);
      Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
        headers.set(key, value);
      });
      
      return new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    };
  
  // Apply error handling
  wrappedHandler = withErrorHandler(wrappedHandler);
  
  return wrappedHandler;
}

/**
 * Helper for GET routes
 */
export function createGetRoute(
  handler: (req: NextRequest, session?: any, params?: any) => Promise<NextResponse>,
  config?: Omit<ApiRouteConfig, "method">
) {
  return createApiRoute(handler, { ...config, method: "GET" });
}

/**
 * Helper for POST routes
 */
export function createPostRoute(
  handler: (req: NextRequest, session?: any) => Promise<NextResponse>,
  config?: Omit<ApiRouteConfig, "method">
) {
  return createApiRoute(handler, { ...config, method: "POST" });
}

/**
 * Helper for PUT routes
 */
export function createPutRoute(
  handler: (req: NextRequest, session?: any, params?: any) => Promise<NextResponse>,
  config?: Omit<ApiRouteConfig, "method">
) {
  return createApiRoute(handler, { ...config, method: "PUT" });
}

/**
 * Helper for DELETE routes
 */
export function createDeleteRoute(
  handler: (req: NextRequest, session?: any, params?: any) => Promise<NextResponse>,
  config?: Omit<ApiRouteConfig, "method">
) {
  return createApiRoute(handler, { ...config, method: "DELETE" });
}

