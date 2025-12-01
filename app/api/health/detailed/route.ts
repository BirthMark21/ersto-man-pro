import { NextRequest } from "next/server";
import { detailedHealthCheck } from "@/lib/monitoring";
import { requireAuth } from "@/lib/auth-middleware";

export async function GET(req: NextRequest) {
  // Detailed health check requires authentication
  await requireAuth(req);
  return detailedHealthCheck(req);
}

