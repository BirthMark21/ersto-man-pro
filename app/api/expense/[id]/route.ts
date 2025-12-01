import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { Expense, ExpenseSchema } from "@/models/Expense";
import { ObjectId } from "mongodb";
import { createGetRoute, createPutRoute, createDeleteRoute } from "@/lib/api-wrapper";
import { validateObjectId } from "@/lib/validation";
import { ValidationError, NotFoundError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

export const GET = createGetRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid expense ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const expenseCollection = db.collection<Expense>("expenses");

    const expense = await expenseCollection.findOne({ _id: new ObjectId(id) });

    if (!expense) {
      throw new NotFoundError("Expense not found");
    }

    return NextResponse.json({ success: true, data: expense }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FINANCE"] }
);

export const PUT = createPutRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid expense ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const expenseCollection = db.collection<Expense>("expenses");

    const body = await req.json();
    delete body._id;

    const validationResult = ExpenseSchema.partial().safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError("Invalid expense data", validationResult.error.errors);
    }

    const expenseData: Partial<Expense> = {
      ...validationResult.data,
      updatedAt: new Date(),
    };

    if (expenseData.createdBy) {
      expenseData.createdBy = new ObjectId(expenseData.createdBy as unknown as string);
    }

    const result = await expenseCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: expenseData }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError("Expense not found");
    }

    logger.info("Expense updated", "PUT /api/expense/[id]", {
      expenseId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Expense updated successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FINANCE"] }
);

export const DELETE = createDeleteRoute(
  async (req: NextRequest, session, params: Promise<{ id: string }>) => {
    const { id } = await params;

    if (!validateObjectId(id)) {
      throw new ValidationError("Invalid expense ID");
    }

    const client = await clientPromise;
    const db = client.db();
    const expenseCollection = db.collection<Expense>("expenses");

    const result = await expenseCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError("Expense not found");
    }

    logger.info("Expense deleted", "DELETE /api/expense/[id]", {
      expenseId: id,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true, message: "Expense deleted successfully" }, { status: 200 });
  },
  { allowedRoles: ["ADMIN", "FINANCE"] }
);

