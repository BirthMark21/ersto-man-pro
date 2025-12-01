import { z } from "zod";

// Reservation Status Enum
export const ReservationStatus = z.enum([
  "PENDING",
  "CONFIRMED",
  "SEATED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW"
]);

// Reservation Schema
export const ReservationSchema = z.object({
  _id: z.string().optional(),
  tableId: z.string().optional(),
  customerName: z.string().min(1, "Customer name is required"),
  customerEmail: z.union([
    z.string().email("Invalid email address"),
    z.literal("")
  ]).optional(),
  customerPhone: z.union([z.string(), z.literal("")]).optional(), // Make phone optional - can be empty string
  tableNumber: z.union([z.string(), z.number()]).transform((val) => String(val)).pipe(z.string().min(1, "Table number is required")),
  reservationDate: z.union([z.date(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      const date = new Date(val);
      if (isNaN(date.getTime())) {
        throw new Error("Invalid date format");
      }
      return date;
    }
    return val;
  }),
  reservationTime: z.string().min(1, "Reservation time is required"), // Format: "HH:MM"
  numberOfGuests: z.union([z.number(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      const parsed = parseInt(val, 10);
      return isNaN(parsed) ? 1 : parsed;
    }
    return val;
  }).pipe(z.number().min(1, "Number of guests must be at least 1")),
  status: ReservationStatus.default("PENDING"),
  specialRequests: z.string().optional(), // Dietary restrictions, preferences, etc.
  notes: z.string().optional(), // Internal notes
  confirmationCode: z.string().optional(), // Unique confirmation code
  reminderSent: z.boolean().default(false),
  createdAt: z.union([z.date(), z.string()]).optional().transform((val) => {
    if (!val) return new Date();
    if (typeof val === 'string') return new Date(val);
    return val;
  }).default(() => new Date()),
  updatedAt: z.union([z.date(), z.string()]).optional().transform((val) => {
    if (!val) return new Date();
    if (typeof val === 'string') return new Date(val);
    return val;
  }).default(() => new Date()),
});

export type ReservationStatus = z.infer<typeof ReservationStatus>;
export type Reservation = z.infer<typeof ReservationSchema>;

