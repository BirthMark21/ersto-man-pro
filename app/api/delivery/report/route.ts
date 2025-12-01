import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { createGetRoute } from "@/lib/api-wrapper";
import { rateLimitConfigs } from "@/lib/rate-limiter";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session) => {
    const dbClient = await clientPromise;
    const db = dbClient.db();
    
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    
    const query: any = {};
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }
    
    const orders = await db.collection("delivery").find(query).toArray();

    let totalSales = 0;
    let totalTax = 0;
    let totalDiscounts = 0;
    const dailySales: Record<string, number> = {};

    orders.forEach((order) => {
      const date = order.createdAt.toISOString().split("T")[0];
      if (!dailySales[date]) dailySales[date] = 0;

      dailySales[date] += order.finalAmount || 0;
      totalSales += order.finalAmount || 0;
      totalTax += order.tax || 0;
      totalDiscounts += order.discount || 0;
    });

    logger.info("Delivery report generated", "GET /api/delivery/report", {
      userId: session?.user?.id,
      orderCount: orders.length,
    });

    return NextResponse.json({
      success: true,
      totalSales,
      totalTax,
      totalDiscounts,
      dailySales,
      orderCount: orders.length,
      orders,
    }, { status: 200 });
  },
  {
    allowedRoles: ["ADMIN", "FINANCE"],
    rateLimit: rateLimitConfigs.reports,
  }
);
