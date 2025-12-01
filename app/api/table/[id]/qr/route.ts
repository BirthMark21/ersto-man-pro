import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { validateObjectId } from "@/lib/validation";
import { createGetRoute } from "@/lib/api-wrapper";
import { UserRole } from "@/models/User";
import { ObjectId } from "mongodb";
import QRCode from "qrcode";

// GET - Generate QR code for table
export const GET = createGetRoute(
  async (req: NextRequest, session, params) => {
    const { id } = params;

    if (!validateObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();
    const table = await db.collection("tables").findOne({ _id: new ObjectId(id) });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    // Generate QR code with colorful gradient
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const qrData = `${baseUrl}/order/qr?table=${table.tableNumber}`;
    
    // Generate QR code with gradient colors (blue to purple to pink)
    const qrCode = await QRCode.toDataURL(qrData, {
      color: {
        dark: '#000000', // Black for QR code modules
        light: '#FFFFFF', // White background
      },
      errorCorrectionLevel: 'H', // High error correction for better scanning
      margin: 2,
      width: 400,
    });

    // Update table with QR code
    await db.collection("tables").updateOne(
      { _id: new ObjectId(id) },
      { $set: { qrCode, updatedAt: new Date() } }
    );

    return NextResponse.json({
      success: true,
      data: {
        qrCode,
        tableNumber: table.tableNumber,
        qrUrl: qrData,
      },
    });
  },
  {
    requireAuth: true,
    allowedRoles: [UserRole.ADMIN, UserRole.FB, UserRole.POS],
  }
);

