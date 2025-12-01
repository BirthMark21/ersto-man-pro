import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { TableOrderSchema } from "@/models/Orders";
import { withTransaction } from "@/lib/db-transactions";
import { ValidationError, NotFoundError, withErrorHandler } from "@/lib/api-error-handler";
import { validateAndSanitize, validateObjectId, sanitizeNumber } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/auth";
import clientPromise from "@/lib/mongodb";

// Tax rate constant (should be configurable via environment variable)
const TAX_RATE = parseFloat(process.env.TAX_RATE || "0.15");

export const POST = withErrorHandler(async (req: NextRequest) => {
  // Check authentication
  const authSession = await getServerSession(authOptions);
  if (!authSession) {
    throw new ValidationError("Authentication required");
  }

  const body = await req.json();

  // Validate and sanitize input
  if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
    throw new ValidationError("At least one item is required");
  }

  // Validate and sanitize each item
  const sanitizedItems = body.items.map((item: any) => {
    if (!validateObjectId(item.itemId)) {
      throw new ValidationError(`Invalid item ID format: ${item.itemId}`);
    }

    const quantity = sanitizeNumber(item.quantity);
    if (quantity === null || quantity <= 0) {
      throw new ValidationError(`Invalid quantity for item: ${item.itemId}`);
    }

    return {
      itemId: item.itemId,
      quantity,
    };
  });

  // Sanitize discount
  const discount = sanitizeNumber(body.discount) || 0;
  if (discount < 0) {
    throw new ValidationError("Discount cannot be negative");
  }

  // Execute order creation within a transaction
  const result = await withTransaction(async (session, db) => {
    let totalAmount = 0;
    const itemDetails: Array<{
      itemId: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
      requiredStock: Array<{ stockId: string; quantity: number }>;
    }> = [];

    // Fetch and validate all items first
    for (const item of sanitizedItems) {
      const itemData = await db
        .collection("items")
        .findOne({ _id: new ObjectId(item.itemId) }, { session });

      if (!itemData) {
        throw new NotFoundError(`Item not found: ${item.itemId}`);
      }

      const unitPrice = sanitizeNumber(itemData.price);
      if (unitPrice === null || unitPrice < 0) {
        throw new ValidationError(`Invalid price for item: ${itemData.name}`);
      }

      const subtotal = item.quantity * unitPrice;
      totalAmount += subtotal;

      itemDetails.push({
        itemId: item.itemId,
        quantity: item.quantity,
        unitPrice,
        subtotal,
        requiredStock: itemData.requiredStock || [],
      });
    }

    // Calculate tax and final amount
    const taxAmount = totalAmount * TAX_RATE;
    const finalAmount = totalAmount + taxAmount - discount;

    // Validate stock availability and prepare stock updates
    const stockUpdates: Array<{
      stockId: ObjectId;
      requiredQuantity: number;
      currentStock: number;
      itemName: string;
    }> = [];

    for (const itemDetail of itemDetails) {
      for (const requiredStock of itemDetail.requiredStock) {
        if (!validateObjectId(requiredStock.stockId)) {
          throw new ValidationError(`Invalid stock ID: ${requiredStock.stockId}`);
        }

        const stock = await db
          .collection("stocks")
          .findOne({ _id: new ObjectId(requiredStock.stockId) }, { session });

        if (!stock) {
          throw new NotFoundError(`Stock not found for item: ${itemDetail.itemId}`);
        }

        const requiredQuantity = requiredStock.quantity * itemDetail.quantity;
        const currentStock = sanitizeNumber(stock.currentStock) || 0;

        if (currentStock < requiredQuantity) {
          throw new ValidationError(
            `Insufficient stock. Available: ${currentStock}, Required: ${requiredQuantity}`
          );
        }

        stockUpdates.push({
          stockId: new ObjectId(requiredStock.stockId),
          requiredQuantity,
          currentStock,
          itemName: itemDetail.itemId,
        });
      }
    }

    // Deduct stock (within transaction)
    for (const stockUpdate of stockUpdates) {
      const updateResult = await db.collection("stocks").updateOne(
        { _id: stockUpdate.stockId },
        { $inc: { currentStock: -stockUpdate.requiredQuantity } },
        { session }
      );

      if (updateResult.modifiedCount === 0) {
        throw new ValidationError(`Failed to update stock: ${stockUpdate.stockId}`);
      }
    }

    // Generate order number if not provided
    const orderNumber = body.orderNumber || `ORDER-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    // Get customer ID from auth session
    const customerId = authSession.user?.id || "walk-in";
    
    // Get waiter ID (default to "system" for customer orders)
    const waiterId = body.waiterId || "system";
    
    // Validate order data with Zod
    const orderData = {
      ...body,
      orderNumber,
      customerId,
      waiterId,
      numberOfGuests: body.numberOfGuests || 1,
      items: itemDetails.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        subtotal: item.subtotal,
        unitPrice: item.unitPrice,
      })),
      totalAmount,
      tax: taxAmount,
      finalAmount,
      discount,
      tableNumber: body.tableNumber,
      status: body.status || "AWAITING_APPROVAL",
      paymentMethod: body.paymentMethod || "MOBILE_PAYMENT",
    };

    const validationResult = validateAndSanitize(TableOrderSchema, orderData);
    if (!validationResult.success) {
      throw new ValidationError("Order validation failed", validationResult.errors);
    }

    // Insert order (within transaction)
    // Remove _id if present (MongoDB will generate it)
    const { _id, ...orderDataWithoutId } = validationResult.data as any;
    const newOrder = {
      ...orderDataWithoutId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await db.collection("orders").insertOne(newOrder, { session });

    const createdOrder = {
      ...newOrder,
      _id: insertResult.insertedId,
    };

    logger.info("Order created successfully", "POST /api/order", {
      orderId: insertResult.insertedId,
      totalAmount,
      taxAmount,
      finalAmount,
    });


    return {
      success: true,
      orderId: insertResult.insertedId,
      orderNumber: orderNumber,
      finalAmount,
      tax: taxAmount,
      totalAmount,
    };
  });

  return NextResponse.json(result, { status: 201 });
});

export const GET = withErrorHandler(async (req: NextRequest) => {
  // Check authentication
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new ValidationError("Authentication required");
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "50");
  const skip = (page - 1) * limit;

  const client = await clientPromise;
  const db = client.db();

  // Fetch orders with pagination
  const orders = await db
    .collection("orders")
    .find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();

  const total = await db.collection("orders").countDocuments();

  logger.info("Orders fetched", "GET /api/order", {
    count: orders.length,
    page,
    limit,
    total,
  });

  return NextResponse.json(
    {
      success: true,
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
    { status: 200 }
  );
});

