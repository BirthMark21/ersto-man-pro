import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { DeliveryOrderSchema, OrderStatus } from "@/models/DeliveryOrders";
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
    const order = await db.collection("delivery").findOne({ _id: new ObjectId(id) });

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    return NextResponse.json({ success: true, order }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "POS", "FINANCE"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const body = await req.json();
    const validatedOrder = DeliveryOrderSchema.omit({ _id: true }).parse(body);

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const result = await db.collection("delivery").updateOne(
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

    logger.info("Delivery order updated", "PUT /api/delivery/[id]", {
      orderId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Order updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "POS"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid order ID");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const result = await db.collection("delivery").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Order not found");
    }

    logger.info("Delivery order deleted", "DELETE /api/delivery/[id]", {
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

    if (!OrderStatus.options.includes(status)) {
      throw new ValidationError("Invalid order status");
    }

    const dbClient = await clientPromise;
    const db = dbClient.db();
    const ordersCollection = db.collection("delivery");

    const updateResult = await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } }
    );

    if (updateResult.matchedCount === 0) {
      throw new NotFoundError("Order not found");
    }

    const updatedOrder = await ordersCollection.findOne({ _id: new ObjectId(id) });

    logger.info("Delivery order status updated", "PATCH /api/delivery/[id]", {
      orderId: id,
      status,
      userId: session?.user?.id,
    });

    return NextResponse.json({ message: "Order status updated", order: updatedOrder }, { status: 200 });
  },
  { method: "PATCH", allowedRoles: ["ADMIN", "POS"] }
);
