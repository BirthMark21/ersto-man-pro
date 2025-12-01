import { MongoClient, MongoClientOptions } from "mongodb";

// Use MONGO_URI directly from environment variable - don't modify it
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/eresto_new";

if (!MONGO_URI) {
  throw new Error("Please define the MONGO_URI environment variable in your .env.local file");
}

// Determine if this is a MongoDB Atlas connection (mongodb+srv://)
const isAtlasConnection = MONGO_URI.startsWith("mongodb+srv://");
const isLocalMongo = MONGO_URI.startsWith("mongodb://localhost") || MONGO_URI.startsWith("mongodb://127.0.0.1");

// Default database name for extraction (not modification)
const DEFAULT_DB_NAME = "eresto_new";

// MongoDB connection options
const options: MongoClientOptions = {
  // Connection pool options
  maxPoolSize: 10,
  minPoolSize: 2,
  // Server selection timeout (increased for better reliability)
  serverSelectionTimeoutMS: 30000,
  // Socket timeout
  socketTimeoutMS: 45000,
  // Connection timeout
  connectTimeoutMS: 30000,
  // Retry writes
  retryWrites: true,
  // Retry reads
  retryReads: true,
  // Heartbeat frequency
  heartbeatFrequencyMS: 10000,
  // Direct connection (for non-replica sets)
  directConnection: false,
};

// SSL/TLS options for MongoDB Atlas
if (isAtlasConnection) {
  // Use TLS for Atlas connections (mongodb+srv://)
  // Note: mongodb+srv:// automatically uses TLS, so we don't need to set it explicitly
  // But we can set validation options
  options.tlsAllowInvalidCertificates = false;
  options.tlsAllowInvalidHostnames = false;
} else if (isLocalMongo) {
  // For local MongoDB, disable SSL/TLS
  options.tls = false;
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

// Extract database name from connection string for logging
function getDatabaseName(uri: string): string | undefined {
  const match = uri.match(/mongodb\+srv:\/\/[^/]+\/([^?]+)/) || uri.match(/mongodb:\/\/[^/]+\/([^?]+)/);
  return match && match[1] && match[1].length > 0 ? match[1] : undefined;
}

// Check if connection string format is valid
function validateConnectionString(uri: string): { valid: boolean; error?: string } {
  if (uri.startsWith("mongodb+srv://")) {
    // Check if database name is missing (goes directly from .net/ to ?)
    if (uri.match(/mongodb\+srv:\/\/[^/]+\/\?/)) {
      return {
        valid: false,
        error: "Database name is missing in connection string. Format should be: mongodb+srv://user:pass@cluster.mongodb.net/database_name?options"
      };
    }
    // Check if database name exists
    const dbName = getDatabaseName(uri);
    if (!dbName) {
      return {
        valid: false,
        error: "Database name is missing. Add database name before query parameters: /your_database_name?"
      };
    }
  }
  return { valid: true };
}

// Connection function with error handling and retry logic
async function createConnection(retries = 3): Promise<MongoClient> {
  // Check connection string format and warn if needed (but don't fail)
  const validation = validateConnectionString(MONGO_URI);
  if (!validation.valid) {
    console.warn("\n⚠️  MongoDB Connection String Warning:");
    console.warn(`   ${validation.error}`);
    console.warn(`\n   Your current connection string: ${MONGO_URI.replace(/:[^:@]+@/, ':****@')}`);
    console.warn(`\n   Correct format example:`);
    console.warn(`   mongodb+srv://username:password@cluster.mongodb.net/eresto_new?retryWrites=true&w=majority`);
    console.warn(`\n   Using default database name '${DEFAULT_DB_NAME}' for now.`);
    console.warn(`   Please update your MONGO_URI in .env.local file to include the database name.\n`);
  }
  
  const dbName = getDatabaseName(MONGO_URI) || DEFAULT_DB_NAME;
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      client = new MongoClient(MONGO_URI, options);
      await client.connect();
      
      // Test the connection with the database
      const db = client.db(dbName);
      await db.admin().ping();
      
      console.log(`✓ MongoDB connected successfully to database '${dbName}' (attempt ${attempt})`);
      return client;
    } catch (error: any) {
      const isLastAttempt = attempt === retries;
      
      // Provide helpful error messages for SSL/TLS and connection errors
      if (error.message?.includes("SSL") || error.message?.includes("TLS") || error.message?.includes("alert number 80") || 
          error.message?.includes("ECONNREFUSED") || error.message?.includes("ENOTFOUND") || 
          error.message?.includes("ECONNRESET") || error.name === "MongoServerSelectionError") {
        if (attempt === 1) {
          // Only show full instructions on first attempt
          console.error(`\n⚠️  MongoDB Connection Error:`);
          console.error(`   Error: ${error.name || 'Unknown'} - ${error.message}`);
          console.error("   This usually means:");
          if (isLocalMongo) {
            console.error("   1. MongoDB is not running locally");
            console.error("   2. MongoDB is running on a different port");
            console.error("   3. Firewall is blocking the connection");
            console.error("\n   Steps to fix:");
            console.error("   1. Make sure MongoDB is running: `mongod` or check your MongoDB service");
            console.error("   2. Verify the port in your connection string matches MongoDB's port (default: 27017)");
            console.error("   3. Check if MongoDB is accessible: `mongosh` or `mongo`");
          } else {
            console.error("   1. Your IP address is not whitelisted in MongoDB Atlas");
            console.error("   2. Your connection string format is incorrect");
            console.error("   3. Network/firewall issues");
            console.error("\n   Steps to fix:");
            console.error("   1. Go to MongoDB Atlas Dashboard → Network Access");
            console.error("   2. Click 'Add IP Address' → 'Add Current IP Address'");
            console.error("   3. Or use '0.0.0.0/0' for development (allows all IPs)");
            console.error("   4. Wait 1-2 minutes for changes to propagate");
          }
          console.error(`\n   Your connection string: ${MONGO_URI.replace(/:[^:@]+@/, ':****@')}`);
          console.error(`   Database name: ${dbName || 'NOT SPECIFIED - Add /database_name before ?'}\n`);
        } else {
          console.error(`⚠️  Retrying connection (attempt ${attempt}/${retries})...`);
        }
        
        if (isLastAttempt) {
          // Don't throw error, just log and return null - let the app continue
          console.error(`\n❌ MongoDB connection failed after ${retries} attempts.`);
          console.error("   The application will continue but database operations will fail.");
          console.error("   Please fix the connection issue and restart the server.\n");
          throw new Error(
            `MongoDB connection failed. Please check your IP whitelist and connection string. ` +
            `Error: ${error.message}`
          );
        }
      } else {
        // For other errors, just log and retry
        console.error(`MongoDB connection attempt ${attempt}/${retries} failed:`, error.message);
        
        if (isLastAttempt) {
          throw error;
        }
      }
      
      // Wait before retrying (exponential backoff)
      if (!isLastAttempt) {
        const waitTime = 2000 * attempt; // 2s, 4s, 6s
        console.log(`   Waiting ${waitTime/1000}s before retry...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
  
  throw new Error("MongoDB connection failed after all retry attempts");
}

// Check if the environment is development or production
if (process.env.NODE_ENV === "development") {
  // In development, use a global variable to preserve the client across hot reloads
  if (!(global as any)._mongoClientPromise) {
    (global as any)._mongoClientPromise = createConnection();
  }
  clientPromise = (global as any)._mongoClientPromise;
} else {
  // In production, create a new client
  // Note: Connection errors will be caught by the unhandled rejection handler in server.js
  clientPromise = createConnection();
}

export default clientPromise;
