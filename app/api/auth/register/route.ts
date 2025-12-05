import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import bcrypt from "bcrypt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, phoneNumber } = body;
    
    // Validate required fields
    if (!name || !email || !password || !phoneNumber) {
      return NextResponse.json(
        { message: "Name, email, phone number, and password are required" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const client = await clientPromise;
    const db = client.db();


    // Check if user already exists by email or phone
    const existingUser = await db.collection("users").findOne({
      $or: [{ email }, { phoneNumber }]
    });
    if (existingUser) {
      return NextResponse.json(
        { message: "User with this email or phone number already exists" },
        { status: 400 }
      );
    }

    // Always set role to CUSTOMER for public signup (security: ignore any role from request)
    const user = await db.collection("users").insertOne({
      name,
      email,
      password: hashedPassword,
      phoneNumber: phoneNumber, // Phone number is now required
      role: "CUSTOMER", // Default role for all signups
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json(
      { message: "User created successfully", userId: user.insertedId },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error registering user:", error);
    return NextResponse.json(
      { message: "Something went wrong", error },
      { status: 500 }
    );
  }
}
