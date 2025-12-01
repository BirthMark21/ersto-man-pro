import { config } from "dotenv";
import { resolve } from "path";
import { MongoClient } from "mongodb";

// Load environment variables from .env.local
// This will look for .env.local in the project root (one level up from scripts/)
const envResult = config({ path: resolve(process.cwd(), ".env.local") });

// Get MONGO_URI from environment
let MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not set in .env.local file!");
  console.error("Please make sure your .env.local file contains:");
  console.error("MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/eresto_new?retryWrites=true&w=majority");
  process.exit(1);
}

// Extract database name from connection string or use default
let databaseName = "eresto_new"; // Default database name
const dbMatch = MONGO_URI.match(/mongodb\+srv:\/\/[^/]+\/([^?]+)/);
if (dbMatch && dbMatch[1]) {
  databaseName = dbMatch[1];
} else if (!MONGO_URI.includes("/") || MONGO_URI.match(/mongodb\+srv:\/\/[^/]+\?/)) {
  // No database name in connection string, add it
  if (MONGO_URI.includes("?")) {
    MONGO_URI = MONGO_URI.replace("?", `/${databaseName}?`);
  } else {
    MONGO_URI = MONGO_URI + `/${databaseName}`;
  }
}

// Ensure retryWrites and w=majority are present
if (!MONGO_URI.includes("retryWrites=true")) {
  MONGO_URI += (MONGO_URI.includes("?") ? "&" : "?") + "retryWrites=true";
}
if (!MONGO_URI.includes("w=majority")) {
  MONGO_URI += "&w=majority";
}

// Log the connection string (masked for security)
const maskedUri = MONGO_URI.replace(/:[^:@]+@/, ":****@");
console.log(`📡 Connecting to: ${maskedUri}\n`);

// Create MongoDB client with proper SSL/TLS options
const client = new MongoClient(MONGO_URI, {
  tls: true,
  tlsAllowInvalidCertificates: false,
  serverSelectionTimeoutMS: 60000, // 60 seconds
  connectTimeoutMS: 60000,
  retryWrites: true,
  retryReads: true,
  maxPoolSize: 10,
});
const clientPromise = client.connect();

/**
 * Database Migration Script
 * This script initializes the database by creating indexes and optionally seeding initial data
 */

async function createIndexes() {
  try {
    const client = await clientPromise;
    // Use the database name from the connection string, or default
    const dbName = databaseName || "eresto_new";
    const db = client.db(dbName);

    console.log("🔧 Creating database indexes...");

    // Users collection indexes
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("users").createIndex({ role: 1 });
    console.log("✅ Users indexes created");

    // Items collection indexes
    await db.collection("items").createIndex({ categoryId: 1 });
    await db.collection("items").createIndex({ isActive: 1 });
    await db.collection("items").createIndex({ isFeatured: 1 });
    console.log("✅ Items indexes created");

    // Item Categories collection indexes
    await db.collection("itemcategories").createIndex({ type: 1 });
    await db.collection("itemcategories").createIndex({ isActive: 1 });
    console.log("✅ Item Categories indexes created");

    // Orders collection indexes
    await db.collection("orders").createIndex({ orderNumber: 1 }, { unique: true });
    await db.collection("orders").createIndex({ status: 1 });
    await db.collection("orders").createIndex({ tableNumber: 1 });
    await db.collection("orders").createIndex({ createdAt: -1 });
    console.log("✅ Orders indexes created");

    // Delivery Orders collection indexes
    await db.collection("deliveryorders").createIndex({ orderNumber: 1 }, { unique: true });
    await db.collection("deliveryorders").createIndex({ Userid: 1 });
    await db.collection("deliveryorders").createIndex({ status: 1 });
    await db.collection("deliveryorders").createIndex({ createdAt: -1 });
    console.log("✅ Delivery Orders indexes created");

    // Stock collection indexes
    await db.collection("stocks").createIndex({ categoryId: 1 });
    await db.collection("stocks").createIndex({ isActive: 1 });
    await db.collection("stocks").createIndex({ name: 1 });
    console.log("✅ Stocks indexes created");

    // Stock Categories collection indexes
    await db.collection("stockcategories").createIndex({ name: 1 });
    console.log("✅ Stock Categories indexes created");

    // Blogs collection indexes
    await db.collection("blogs").createIndex({ slug: 1 }, { unique: true, sparse: true });
    await db.collection("blogs").createIndex({ published: 1 });
    await db.collection("blogs").createIndex({ createdAt: -1 });
    console.log("✅ Blogs indexes created");

    // Contents collection indexes (for Mongoose model)
    await db.collection("contents").createIndex({ scheduleTime: 1 });
    await db.collection("contents").createIndex({ status: 1 });
    await db.collection("contents").createIndex({ platformName: 1 });
    console.log("✅ Contents indexes created");

    // Feedback collection indexes
    await db.collection("feedbacks").createIndex({ createdAt: -1 });
    await db.collection("feedbacks").createIndex({ rating: 1 });
    console.log("✅ Feedbacks indexes created");

    // Expenses collection indexes
    await db.collection("expenses").createIndex({ date: -1 });
    await db.collection("expenses").createIndex({ category: 1 });
    console.log("✅ Expenses indexes created");

    // Trainings collection indexes
    await db.collection("trainings").createIndex({ createdAt: -1 });
    console.log("✅ Trainings indexes created");

    // Waitress collection indexes
    await db.collection("waitresses").createIndex({ email: 1 }, { unique: true, sparse: true });
    console.log("✅ Waitresses indexes created");

    // Tables collection indexes
    await db.collection("tables").createIndex({ tableNumber: 1 }, { unique: true });
    await db.collection("tables").createIndex({ status: 1 });
    await db.collection("tables").createIndex({ "location.section": 1 });
    await db.collection("tables").createIndex({ isActive: 1 });
    console.log("✅ Tables indexes created");

    // Reservations collection indexes
    await db.collection("reservations").createIndex({ reservationDate: 1, reservationTime: 1 });
    await db.collection("reservations").createIndex({ tableNumber: 1 });
    await db.collection("reservations").createIndex({ status: 1 });
    await db.collection("reservations").createIndex({ confirmationCode: 1 }, { unique: true, sparse: true });
    await db.collection("reservations").createIndex({ createdAt: -1 });
    console.log("✅ Reservations indexes created");

    // NextAuth collections (created automatically, but we can add indexes)
    await db.collection("accounts").createIndex({ userId: 1 });
    await db.collection("sessions").createIndex({ userId: 1 });
    await db.collection("sessions").createIndex({ expires: 1 });
    console.log("✅ NextAuth indexes created");

    console.log("\n✨ All indexes created successfully!");
  } catch (error) {
    console.error("❌ Error creating indexes:", error);
    throw error;
  }
}

async function verifyCollections() {
  try {
    console.log("\n📊 Verifying database connection...");
    
    // Test connection first
    const client = await clientPromise;
    await client.db("admin").admin().ping();
    console.log("✅ Successfully connected to MongoDB Atlas!");
    
    // Use the database name from the connection string, or default
    const dbName = databaseName || "eresto_new";
    const db = client.db(dbName);
    
    console.log(`📁 Using database: ${dbName}`);
    console.log(`💡 Note: Database will be created automatically when you insert data.`);
    
    try {
      const collections = await db.listCollections().toArray();
      console.log(`✅ Connected to database: ${db.databaseName}`);
      console.log(`📦 Found ${collections.length} collections`);
      
      if (collections.length > 0) {
        console.log("\nCollections:");
        collections.forEach((col) => {
          console.log(`  - ${col.name}`);
        });
      } else {
        console.log("ℹ️  No collections found yet. They will be created when you insert data.");
      }
    } catch (dbError: any) {
      // Database might not exist yet, which is fine
      if (dbError.code === 26 || dbError.message?.includes("not found")) {
        console.log(`ℹ️  Database '${dbName}' doesn't exist yet. It will be created when you insert data.`);
      } else {
        throw dbError;
      }
    }
  } catch (error: any) {
    console.error("\n❌ Error connecting to MongoDB Atlas:");
    console.error("Error details:", error.message);
    
    if (error.message?.includes("SSL") || error.message?.includes("TLS")) {
      console.error("\n💡 SSL/TLS Error - Possible causes:");
      console.error("   1. Your IP address is not whitelisted in MongoDB Atlas");
      console.error("   2. Network/firewall blocking the connection");
      console.error("\n🔧 To fix:");
      console.error("   1. Go to MongoDB Atlas → Network Access");
      console.error("   2. Click 'Add IP Address'");
      console.error("   3. Click 'Allow Access from Anywhere' (for testing)");
      console.error("   4. Wait 1-2 minutes for changes to take effect");
    } else if (error.message?.includes("authentication")) {
      console.error("\n💡 Authentication Error:");
      console.error("   Check your username and password in the connection string");
    } else {
      console.error("\n💡 Connection Error:");
      console.error("   Please check your MongoDB Atlas cluster status");
    }
    
    throw error;
  }
}

async function migrate() {
  try {
    console.log("🚀 Starting database migration...\n");
    
    await verifyCollections();
    await createIndexes();
    
    console.log("\n✅ Migration completed successfully!");
    console.log("\n💡 Collections will be created automatically when you insert data.");
    console.log("💡 You can now start using the application!");
    
    // Close the connection
    await client.close();
    process.exit(0);
  } catch (error: any) {
    console.error("\n❌ Migration failed:", error.message || error);
    
    // Provide helpful error messages
    if (error.message?.includes("SSL") || error.message?.includes("tlsv1")) {
      console.error("\n🔒 SSL/TLS Connection Error Detected!");
      console.error("\n📋 Common Solutions:");
      console.error("1. Check MongoDB Atlas Network Access:");
      console.error("   - Go to: https://cloud.mongodb.com/");
      console.error("   - Click 'Network Access' → 'Add IP Address'");
      console.error("   - Click 'Allow Access from Anywhere' (0.0.0.0/0) for testing");
      console.error("   - Wait 1-2 minutes for changes to take effect");
      console.error("\n2. Verify your connection string is correct");
      console.error("3. Check if your firewall/antivirus is blocking the connection");
    }
    
    if (error.message?.includes("ECONNREFUSED") || error.message?.includes("timeout")) {
      console.error("\n🌐 Network Connection Error!");
      console.error("   - Check your internet connection");
      console.error("   - Verify MongoDB Atlas cluster is running");
      console.error("   - Check IP whitelist in MongoDB Atlas");
    }
    
    // Close the connection even on error
    await client.close().catch(() => {});
    process.exit(1);
  }
}

// Run migration
migrate();

