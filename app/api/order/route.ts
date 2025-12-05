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
  // Check authentication - support both NextAuth session and Bearer token
  const authSession = await getServerSession(authOptions);
  let customerId: string | null = null;
  let authenticated = false;

  if (authSession) {
    // Web app user with NextAuth session
    customerId = authSession.user?.id || null;
    authenticated = true;
  } else {
    // Check for Bearer token (Telegram bot)
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      // Allow Bearer token authentication (even if token is empty, we'll use customerId from body)
      authenticated = true;
    }
  }

  // Get body early to check for customerId
  const body = await req.json();

  // If not authenticated via session/token, allow if customerId is provided in body
  if (!authenticated) {
    if (body.customerId) {
      // Allow order creation with customerId in body (for Telegram bot)
      customerId = body.customerId;
      authenticated = true;
    } else {
      throw new ValidationError("Authentication required");
    }
  }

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
  let result;
  try {
    result = await withTransaction(async (session, db) => {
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
      try {
        const itemData = await db
          .collection("items")
          .findOne({ _id: new ObjectId(item.itemId) }, session ? { session } : {});

        if (!itemData) {
          logger.error(`Item not found: ${item.itemId}`, "POST /api/order");
          throw new NotFoundError(`Item not found: ${item.itemId}`);
        }

        const unitPrice = sanitizeNumber(itemData.price);
        if (unitPrice === null || unitPrice < 0) {
          logger.error(`Invalid price for item: ${itemData.name}`, "POST /api/order", {
            price: itemData.price,
            itemId: item.itemId,
          });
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
      } catch (error) {
        logger.error(`Error processing item ${item.itemId}`, "POST /api/order", error);
        throw error;
      }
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
        try {
          if (!validateObjectId(requiredStock.stockId)) {
            logger.error(`Invalid stock ID: ${requiredStock.stockId}`, "POST /api/order");
            throw new ValidationError(`Invalid stock ID: ${requiredStock.stockId}`);
          }

          const stock = await db
            .collection("stocks")
            .findOne({ _id: new ObjectId(requiredStock.stockId) }, session ? { session } : {});

          if (!stock) {
            logger.error(`Stock not found: ${requiredStock.stockId}`, "POST /api/order", {
              itemId: itemDetail.itemId,
              stockId: requiredStock.stockId,
            });
            throw new NotFoundError(`Stock not found for item: ${itemDetail.itemId}`);
          }

          const requiredQuantity = requiredStock.quantity * itemDetail.quantity;
          const currentStock = sanitizeNumber(stock.currentStock) || 0;

          if (currentStock < requiredQuantity) {
            logger.error(`Insufficient stock`, "POST /api/order", {
              itemId: itemDetail.itemId,
              stockId: requiredStock.stockId,
              available: currentStock,
              required: requiredQuantity,
            });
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
        } catch (error) {
          logger.error(`Error validating stock for item ${itemDetail.itemId}`, "POST /api/order", error);
          throw error;
        }
      }
    }

    // Deduct stock (within transaction)
    for (const stockUpdate of stockUpdates) {
      const updateResult = await db.collection("stocks").updateOne(
        { _id: stockUpdate.stockId },
        { $inc: { currentStock: -stockUpdate.requiredQuantity } },
        session ? { session } : {}
      );

      if (updateResult.modifiedCount === 0) {
        throw new ValidationError(`Failed to update stock: ${stockUpdate.stockId}`);
      }
    }

    // Generate order number if not provided
    const orderNumber = body.orderNumber || `ORDER-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    // Get customer ID - from session, request body, or default to "walk-in"
    if (!customerId) {
      customerId = body.customerId || "walk-in";
    }
    
    // Get waiter ID (default to "system" for customer orders)
    const waiterId = body.waiterId || "system";
    
    // Validate order data with Zod
    const orderData: any = {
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
      status: body.status || "AWAITING_APPROVAL",
      paymentMethod: body.paymentMethod || "MOBILE_PAYMENT",
    };

    // Add optional fields only if they have values (don't include undefined)
    if (body.tableNumber && body.tableNumber.trim() !== '') {
      orderData.tableNumber = String(body.tableNumber).trim();
    }
    if (body.phoneNumber && body.phoneNumber.trim() !== '') {
      orderData.phoneNumber = String(body.phoneNumber).trim();
    }
    if (body.telegramId && body.telegramId.toString().trim() !== '') {
      orderData.telegramId = String(body.telegramId).trim();
    }
    if (body.specialRequirements && body.specialRequirements.trim() !== '') {
      orderData.specialRequirements = String(body.specialRequirements).trim();
    }

    logger.info("Validating order data", "POST /api/order", {
      orderNumber,
      itemCount: orderData.items.length,
      hasPhoneNumber: !!orderData.phoneNumber,
      hasTelegramId: !!orderData.telegramId,
      hasTableNumber: !!orderData.tableNumber,
    });

    const validationResult = validateAndSanitize(TableOrderSchema, orderData);
    if (!validationResult.success) {
      logger.error("Order validation failed", "POST /api/order", {
        errors: validationResult.errors.errors,
        orderData: JSON.stringify(orderData, null, 2),
      });
      throw new ValidationError("Order validation failed", validationResult.errors);
    }

    // Insert order (within transaction)
    // Remove _id if present (MongoDB will generate it)
    const { _id, ...orderDataWithoutId } = validationResult.data as any;
    
    // Ensure optional fields are properly handled (remove undefined values)
    const cleanedOrderData: any = { ...orderDataWithoutId };
    if (cleanedOrderData.tableNumber === undefined) {
      delete cleanedOrderData.tableNumber;
    }
    if (cleanedOrderData.phoneNumber === undefined) {
      delete cleanedOrderData.phoneNumber;
    }
    if (cleanedOrderData.telegramId === undefined) {
      delete cleanedOrderData.telegramId;
    }
    if (cleanedOrderData.specialRequirements === undefined) {
      delete cleanedOrderData.specialRequirements;
    }
    
    const newOrder = {
      ...cleanedOrderData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    logger.info("Inserting order into database", "POST /api/order", {
      orderNumber: newOrder.orderNumber,
      itemCount: newOrder.items?.length,
      hasPhoneNumber: !!newOrder.phoneNumber,
      hasTelegramId: !!newOrder.telegramId,
      customerId: newOrder.customerId,
      waiterId: newOrder.waiterId,
    });

    let insertResult;
    try {
      insertResult = await db.collection("orders").insertOne(newOrder, session ? { session } : {});
    } catch (error) {
      logger.error("Failed to insert order into database", "POST /api/order", error, {
        orderNumber: newOrder.orderNumber,
        orderData: JSON.stringify(newOrder, null, 2),
      });
      throw new InternalServerError("Failed to create order in database", error);
    }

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
      order: createdOrder, // Include full order data for compatibility
    };
    });
  } catch (error) {
    // Log the actual error before it gets converted to a generic 500
    logger.error("Error in order creation transaction", "POST /api/order", error instanceof Error ? error : new Error(String(error)), {
      customerId: body.customerId,
      itemCount: body.items?.length,
      tableNumber: body.tableNumber,
    });
    // Re-throw to let withErrorHandler handle it
    throw error;
  }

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

  // Get status filter - support multiple status values
  const statusParam = searchParams.get("status");
  let statusFilter: any = {};
  if (statusParam) {
    // Handle multiple status values (e.g., ?status=PENDING&status=CONFIRMED)
    const statusValues = searchParams.getAll("status");
    if (statusValues.length > 0) {
      statusFilter.status = { $in: statusValues };
    }
  }

  const client = await clientPromise;
  const db = client.db();

  // Build query with status filter
  const query = Object.keys(statusFilter).length > 0 ? statusFilter : {};

  // Fetch orders with pagination and status filter
  const orders = await db
    .collection("orders")
    .find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();

  const total = await db.collection("orders").countDocuments(query);

  logger.info("Orders fetched", "GET /api/order", {
    count: orders.length,
    page,
    limit,
    total,
  });

  return NextResponse.json(
    {
      success: true,
      data: orders, // Use 'data' for kitchen display compatibility
      orders, // Keep 'orders' for backward compatibility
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

