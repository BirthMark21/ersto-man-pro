import { z } from "zod";
import { ObjectId } from "mongodb";

// Table Status Enum
export const TableStatus = z.enum([
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "CLEANING",
  "OUT_OF_SERVICE"
]);

// Table Schema
export const TableSchema = z.object({
  _id: z.string().optional(),
  tableNumber: z.string().min(1, "Table number is required"),
  name: z.string().optional(), // Optional table name (e.g., "Window Table 1")
  capacity: z.number().min(1, "Capacity must be at least 1"),
  status: TableStatus.default("AVAILABLE"),
  location: z.object({
    x: z.number().optional(), // X position on floor plan
    y: z.number().optional(), // Y position on floor plan
    section: z.string().optional(), // Section name (e.g., "Main Dining", "Outdoor")
  }).optional(),
  qrCode: z.string().optional(), // QR code URL or data
  currentOrderId: z.string().optional(), // Current active order ID
  reservationId: z.string().optional(), // Current reservation ID
  notes: z.string().optional(), // Special notes about the table
  isActive: z.boolean().default(true),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type TableStatus = z.infer<typeof TableStatus>;
export type Table = z.infer<typeof TableSchema>;

