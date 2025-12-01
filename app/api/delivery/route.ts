import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { DeliveryOrderSchema } from "@/models/DeliveryOrders";
import { withTransaction } from "@/lib/db-transactions";
import { ValidationError, NotFoundError, withErrorHandler } from "@/lib/api-error-handler";
import { validateAndSanitize, validateObjectId, sanitizeNumber, sanitizeString } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/auth";

// Tax rate constant
const TAX_RATE = parseFloat(process.env.TAX_RATE || "0.15");

export const POST = withErrorHandler(async (req: NextRequest) => {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new ValidationError("Authentication required");
  }

  const body = await req.json();

  // Validate and sanitize input
  if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
    throw new ValidationError("At least one item is required");
  }

  // Validate delivery address
  if (!body.deliveryAddress || typeof body.deliveryAddress !== 'object') {
    throw new ValidationError("Valid delivery address is required");
  }

  // Sanitize delivery address
  const deliveryAddress = {
    street: sanitizeString(body.deliveryAddress.street || ''),
    city: sanitizeString(body.deliveryAddress.city || ''),
    state: sanitizeString(body.deliveryAddress.state || ''),
    zipCode: sanitizeString(body.deliveryAddress.zipCode || ''),
    phone: sanitizeString(body.deliveryAddress.phone || ''),
  };

  // Validate and sanitize each item
  const sanitizedItems = body.items.map((item: any) => {
    const itemId = validateObjectId(item.itemId);
    if (!itemId) {
      throw new ValidationError(`Invalid item ID format: ${item.itemId}`);
    }

    const quantity = sanitizeNumber(item.quantity);
    if (quantity === null || quantity <= 0) {
      throw new ValidationError(`Invalid quantity for item: ${item.itemId}`);
    }

    return { itemId, quantity };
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
        const currentStock = sanitizeNumber(stock.currentStock) || 0; // FIX: Use currentStock not quantity

        if (currentStock < requiredQuantity) {
          throw new ValidationError(
            `Insufficient stock. Available: ${currentStock}, Required: ${requiredQuantity}`
          );
        }

        stockUpdates.push({
          stockId: new ObjectId(requiredStock.stockId),
          requiredQuantity,
          currentStock,
        });
      }
    }

    // Deduct stock (within transaction)
    for (const stockUpdate of stockUpdates) {
      const updateResult = await db.collection("stocks").updateOne(
        { _id: stockUpdate.stockId },
        { $inc: { currentStock: -stockUpdate.requiredQuantity } }, // FIX: Use currentStock
        { session }
      );

      if (updateResult.modifiedCount === 0) {
        throw new ValidationError(`Failed to update stock: ${stockUpdate.stockId}`);
      }
    }

    // Validate order data with Zod
    const orderData = {
      ...body,
      items: itemDetails.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        subtotal: item.subtotal,
        unitPrice: item.unitPrice,
      })),
      deliveryAddress,
      totalAmount,
      tax: taxAmount,
      finalAmount,
      discount,
      status: body.status || "PENDING",
      userId: session.user.id,
    };

    const validationResult = validateAndSanitize(DeliveryOrderSchema, orderData);
    if (!validationResult.success) {
      throw new ValidationError("Order validation failed", validationResult.errors);
    }

    // Insert order (within transaction)
    const newOrder = {
      ...validationResult.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await db.collection("delivery").insertOne(newOrder, { session });

    logger.info("Delivery order created successfully", "POST /api/delivery", {
      orderId: insertResult.insertedId,
      totalAmount,
      taxAmount,
      finalAmount,
      userId: session.user.id,
    });

    return {
      success: true,
      orderId: insertResult.insertedId,
      finalAmount,
      tax: taxAmount,
      totalAmount,
    };
  });

  return NextResponse.json(result, { status: 201 });
});

export const GET = withErrorHandler(async (req: NextRequest) => {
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
    .collection("delivery")
    .find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();

  const total = await db.collection("delivery").countDocuments();

  logger.info("Delivery orders fetched", "GET /api/delivery", {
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
