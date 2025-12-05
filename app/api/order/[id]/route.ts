import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { TableOrderSchema, OrderStatus } from "@/models/Orders";
import { createGetRoute, createPutRoute, createDeleteRoute, createApiRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const order = await db.collection("orders").findOne({ _id: new ObjectId(id) });

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    return NextResponse.json({ success: true, order }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "POS", "FINANCE"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const body = await req.json();
    const validatedOrder = TableOrderSchema.omit({ _id: true }).parse(body);

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const result = await db.collection("orders").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...validatedOrder,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Order not found");
    }

    const updatedOrder = await db.collection("orders").findOne({ _id: new ObjectId(id) });

    logger.info("Order updated", "PUT /api/order/[id]", {
      orderId: id,
      userId: session?.user?.id,
    });


    return NextResponse.json({ success: true, message: "Order updated successfully", order: updatedOrder }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "KITCHEN", "POS"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const result = await db.collection("orders").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Order not found");
    }

    logger.info("Order deleted", "DELETE /api/order/[id]", {
      orderId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Order deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN"] }
);

export const PATCH = createApiRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const { status } = await req.json();

    if (!Array.isArray(OrderStatus.options) || !OrderStatus.options.includes(status)) {
      throw new ValidationError("Invalid order status");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const ordersCollection = db.collection("orders");

    const updateResult = await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } }
    );

    if (updateResult.matchedCount === 0) {
      throw new NotFoundError("Order not found");
    }

    const updatedOrder = await ordersCollection.findOne({ _id: new ObjectId(id) });

    logger.info("Order status updated", "PATCH /api/order/[id]", {
      orderId: id,
      status,
      userId: session?.user?.id,
    });


    return NextResponse.json({ 
      success: true, 
      message: "Order status updated successfully", 
      order: updatedOrder 
    }, { status: 200 });
  },
  { method: "PATCH", allowedRoles: ["ADMIN", "KITCHEN", "POS"] }
);
