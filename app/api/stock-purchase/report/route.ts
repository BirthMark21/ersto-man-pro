import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createGetRoute } from "@/lib/api-wrapper";
import { rateLimitConfigs } from "@/lib/rate-limiter";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session) => {
    const client = await clientPromise;
    const db = client.db();

    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    if (!startDateParam || !endDateParam) {
      throw new ValidationError("startDate and endDate are required");
    }

    const startDate = new Date(startDateParam);
    const endDate = new Date(endDateParam);
    endDate.setHours(23, 59, 59, 999);

    const purchases = await db.collection("stock_purchases").aggregate([
      {
        $match: {
          purchaseDate: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $addFields: {
          stockIdObject: { $toObjectId: "$stockId" }
        }
      },
      {
        $lookup: {
          from: "stocks",
          localField: "stockIdObject",
          foreignField: "_id",
          as: "stockDetails"
        }
      },
      {
        $unwind: {
          path: "$stockDetails",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 1,
          stockId: 1,
          purchaseDate: 1,
          quantity: 1,
          unitPrice: 1,
          totalCost: { $multiply: ["$quantity", "$unitPrice"] },
          stock: {
            name: "$stockDetails.name",
            categoryId: "$stockDetails.categoryId",
            unit: "$stockDetails.unit",
          }
        }
      }
    ]).toArray();

    logger.info("Stock purchase report generated", "GET /api/stock-purchase/report", {
      userId: session?.user?.id,
      purchaseCount: purchases.length,
    });

    return NextResponse.json({ success: true, data: purchases }, { status: 200 });
  },
  {
    allowedRoles: ["ADMIN", "FINANCE"],
    rateLimit: rateLimitConfigs.reports,
  }
);
