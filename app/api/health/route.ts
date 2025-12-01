import { NextRequest } from "next/server";
import { healthCheck } from "@/lib/monitoring";

export async function GET(req: NextRequest) {
  return healthCheck(req);
}

