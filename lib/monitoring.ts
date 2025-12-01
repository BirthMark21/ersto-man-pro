/**
 * Monitoring and Health Check Utilities
 */

import { NextRequest, NextResponse } from "next/server";
import clientPromise from "./mongodb";
import { logger } from "./logger";

interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  services: {
    database: {
      status: "up" | "down";
      responseTime?: number;
      error?: string;
    };
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
  };
  uptime: number;
  version: string;
}

const startTime = Date.now();

/**
 * Check database connection health
 */
async function checkDatabase(): Promise<{
  status: "up" | "down";
  responseTime?: number;
  error?: string;
}> {
  try {
    const start = Date.now();
    const client = await clientPromise;
    const db = client.db();
    
    // Simple ping to check connection
    await db.admin().ping();
    
    const responseTime = Date.now() - start;
    
    return {
      status: "up",
      responseTime,
    };
  } catch (error) {
    return {
      status: "down",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get memory usage
 */
function getMemoryUsage() {
  if (typeof process !== "undefined" && process.memoryUsage) {
    const usage = process.memoryUsage();
    const used = usage.heapUsed;
    const total = usage.heapTotal;
    const percentage = (used / total) * 100;
    
    return {
      used: Math.round(used / 1024 / 1024), // MB
      total: Math.round(total / 1024 / 1024), // MB
      percentage: Math.round(percentage * 100) / 100,
    };
  }
  
  return {
    used: 0,
    total: 0,
    percentage: 0,
  };
}

/**
 * Health check endpoint handler
 */
export async function healthCheck(req: NextRequest): Promise<NextResponse> {
  const dbHealth = await checkDatabase();
  const memory = getMemoryUsage();
  const uptime = Math.floor((Date.now() - startTime) / 1000); // seconds
  
  const healthStatus: HealthStatus = {
    status: dbHealth.status === "up" ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    services: {
      database: dbHealth,
      memory,
    },
    uptime,
    version: process.env.npm_package_version || "1.0.0",
  };
  
  const statusCode = healthStatus.status === "healthy" ? 200 : 503;
  
  logger.info("Health check performed", "healthCheck", {
    status: healthStatus.status,
    dbStatus: dbHealth.status,
    memoryUsage: memory.percentage,
  });
  
  return NextResponse.json(healthStatus, {
    status: statusCode,
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}

/**
 * Detailed health check with more information
 */
export async function detailedHealthCheck(req: NextRequest): Promise<NextResponse> {
  const dbHealth = await checkDatabase();
  const memory = getMemoryUsage();
  const uptime = Math.floor((Date.now() - startTime) / 1000);
  
  // Get database stats only if database is up
  let dbStats = null;
  if (dbHealth.status === "up") {
    try {
      const client = await clientPromise;
      const db = client.db();
      dbStats = await db.stats();
    } catch (error) {
      logger.error("Failed to get database stats", "detailedHealthCheck", error instanceof Error ? error : new Error(String(error)));
    }
  }
  
  const healthStatus = {
    status: dbHealth.status === "up" ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    services: {
      database: {
        ...dbHealth,
        stats: dbStats ? {
          collections: dbStats.collections,
          dataSize: Math.round(dbStats.dataSize / 1024 / 1024), // MB
          storageSize: Math.round(dbStats.storageSize / 1024 / 1024), // MB
        } : null,
      },
      memory,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
      },
    },
    uptime,
    version: process.env.npm_package_version || "1.0.0",
  };
  
  const statusCode = healthStatus.status === "healthy" ? 200 : 503;
  
  return NextResponse.json(healthStatus, {
    status: statusCode,
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}

/**
 * Error tracking (placeholder for Sentry integration)
 */
export function trackError(error: Error, context?: Record<string, any>) {
  logger.error("Error tracked", "trackError", error, context);
  
  // TODO: Integrate with Sentry
  // if (process.env.SENTRY_DSN) {
  //   Sentry.captureException(error, { extra: context });
  // }
}

/**
 * Track API usage metrics
 */
export function trackApiUsage(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  userId?: string
) {
  logger.info("API usage tracked", "trackApiUsage", {
    method,
    path,
    statusCode,
    duration,
    userId,
  });
  
  // TODO: Send to analytics service
}

