/**
 * Authentication and Authorization Middleware for API Routes
 */

import { NextRequest } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/auth";
import { AuthenticationError, AuthorizationError } from "./api-error-handler";

export type Role = 
  | "ADMIN" 
  | "KITCHEN" 
  | "FB" 
  | "MARKETING" 
  | "FINANCE" 
  | "STOCK_MANAGER" 
  | "POS" 
  | "CUSTOMER" 
  | "ALL";

/**
 * Require authentication for API route
 * Optimized for performance - minimal overhead
 */
export async function requireAuth(req: NextRequest) {
  // Direct session fetch - optimized for speed
  const session = await getServerSession(authOptions);
  
  if (!session) {
    throw new AuthenticationError("Authentication required");
  }
  
  return session;
}

/**
 * Require specific role(s) for API route
 */
export async function requireRole(req: NextRequest, allowedRoles: Role | Role[]) {
  const session = await requireAuth(req);
  
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const userRole = session.user?.role as Role;
  
  // "ALL" means any authenticated user
  if (roles.includes("ALL")) {
    return session;
  }
  
  if (!roles.includes(userRole)) {
    throw new AuthorizationError(
      `Access denied. Required role: ${roles.join(" or ")}, Your role: ${userRole}`
    );
  }
  
  return session;
}

/**
 * Wrapper for API routes that require authentication
 */
export function withAuth<T extends any[]>(
  handler: (req: NextRequest, session: any, ...args: T) => Promise<Response>,
  allowedRoles?: Role | Role[]
) {
  return async (req: NextRequest, ...args: T): Promise<Response> => {
    const session = allowedRoles 
      ? await requireRole(req, allowedRoles)
      : await requireAuth(req);
    
    return handler(req, session, ...args);
  };
}

/**
 * Role-based access control helper
 */
export const rolePermissions = {
  ADMIN: ["ADMIN"],
  KITCHEN: ["ADMIN", "KITCHEN"],
  FB: ["ADMIN", "FB", "POS"],
  MARKETING: ["ADMIN", "MARKETING"],
  FINANCE: ["ADMIN", "FINANCE"],
  STOCK_MANAGER: ["ADMIN", "STOCK_MANAGER", "FINANCE"],
  POS: ["ADMIN", "POS", "FB"],
  CUSTOMER: ["ADMIN", "CUSTOMER"],
  ALL: ["ALL"],
} as const;

/**
 * Check if user has permission for a resource
 */
export function hasPermission(userRole: Role, requiredRole: Role): boolean {
  if (requiredRole === "ALL") return true;
  if (userRole === "ADMIN") return true;
  
  const allowedRoles = rolePermissions[requiredRole as keyof typeof rolePermissions] || [];
  return (allowedRoles as readonly string[]).includes(userRole);
}

