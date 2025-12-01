import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { Expense, ExpenseSchema } from "@/models/Expense";
import { ObjectId } from "mongodb";
import { createGetRoute, createPostRoute } from "@/lib/api-wrapper";
import { validateAndSanitize } from "@/lib/validation";
import { ValidationError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const POST = createPostRoute(
  async (req: NextRequest, session) => {
    const body = await req.json();
    
    // Validate and sanitize
    const validationResult = validateAndSanitize(ExpenseSchema, body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid expense data", validationResult.errors);
    }
    
    const client = await clientPromise;
    const db = client.db();
    const expenseCollection = db.collection<Expense>("expenses");

    const expenseData: Expense = {
      // Required fields
      title: validationResult.data.title,
      amount: validationResult.data.amount,
      category: validationResult.data.category,
      date: validationResult.data.date,
      recurring: validationResult.data.recurring ?? false,
      // Use authenticated user if available, otherwise fall back to anonymous ObjectId
      createdBy: session?.user?.id ? new ObjectId(session.user.id) : new ObjectId(),
      status: validationResult.data.status ?? "Pending",
      priority: validationResult.data.priority ?? "Medium",
      // Optional fields
      description: validationResult.data.description,
      tags: validationResult.data.tags,
      frequency: validationResult.data.frequency,
      notes: validationResult.data.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await expenseCollection.insertOne(expenseData);

    const createdExpense = await expenseCollection.findOne({ _id: result.insertedId });

    logger.info("Expense created", "POST /api/expense", {
      expenseId: result.insertedId,
      userId: session?.user?.id,
    });

    return NextResponse.json(
      { success: true, data: createdExpense },
      { status: 201 }
    );
  },
  { allowedRoles: ["ADMIN", "FINANCE"] }
);

export const GET = createGetRoute(
  async (req: NextRequest) => {
    const client = await clientPromise;
    const db = client.db();
    const expenseCollection = db.collection<Expense>("expenses");
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const expenses = await expenseCollection
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await expenseCollection.countDocuments();

    return NextResponse.json({
      success: true,
      data: expenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FINANCE"] }
);
