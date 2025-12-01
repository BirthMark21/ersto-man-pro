import { config } from "dotenv";
import { resolve } from "path";
import { MongoClient } from "mongodb";
import bcrypt from "bcrypt";

// Load environment variables
config({ path: resolve(process.cwd(), ".env.local") });

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not set in .env.local file!");
  process.exit(1);
}

// User data for each role
const USERS = [
  {
    email: "admin@eresto.com",
    password: "admin123",
    name: "Admin User",
    role: "ADMIN",
  },
  {
    email: "kitchen@eresto.com",
    password: "kitchen123",
    name: "Kitchen Manager",
    role: "KITCHEN",
  },
  {
    email: "fb@eresto.com",
    password: "fb123",
    name: "Front of House Staff",
    role: "FB",
  },
  {
    email: "marketing@eresto.com",
    password: "marketing123",
    name: "Marketing Manager",
    role: "MARKETING",
  },
  {
    email: "customer@eresto.com",
    password: "customer123",
    name: "Customer User",
    role: "CUSTOMER",
  },
  {
    email: "finance@eresto.com",
    password: "finance123",
    name: "Finance Manager",
    role: "FINANCE",
  },
  {
    email: "stock@eresto.com",
    password: "stock123",
    name: "Stock Manager",
    role: "STOCK_MANAGER",
  },
  {
    email: "pos@eresto.com",
    password: "pos123",
    name: "POS Staff",
    role: "POS",
  },
];

async function createAllUsers() {
  const client = new MongoClient(MONGO_URI!);

  try {
    await client.connect();
    const db = client.db();

    console.log("🔐 Creating users for all roles...\n");
    console.log("=" .repeat(60));

    const results = {
      created: 0,
      skipped: 0,
      errors: 0,
    };

    for (const userData of USERS) {
      try {
        // Check if user already exists
        const existingUser = await db.collection("users").findOne({
          email: userData.email,
        });

        if (existingUser) {
          console.log(`⚠️  ${userData.role}: ${userData.email} - Already exists`);
          results.skipped++;
          continue;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(userData.password, 10);

        // Create user
        await db.collection("users").insertOne({
          email: userData.email,
          password: hashedPassword,
          name: userData.name,
          role: userData.role,
          createdAt: new Date(),
          lastLogin: new Date(),
        });

        console.log(`✅ ${userData.role}: ${userData.email} - Created`);
        results.created++;
      } catch (error: any) {
        console.error(`❌ ${userData.role}: ${userData.email} - Error: ${error.message}`);
        results.errors++;
      }
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n📊 Summary:");
    console.log(`   ✅ Created: ${results.created}`);
    console.log(`   ⚠️  Skipped: ${results.skipped}`);
    console.log(`   ❌ Errors: ${results.errors}`);

    if (results.created > 0) {
      console.log("\n📋 Login Credentials:");
      console.log("=".repeat(60));
      USERS.forEach((user) => {
        console.log(`\n${user.role}:`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Password: ${user.password}`);
      });
      console.log("\n" + "=".repeat(60));
      console.log("\n🌐 Access the application at:");
      console.log("   http://localhost:3000/login");
      console.log("\n💡 After login, you'll be redirected based on your role.");
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

createAllUsers();

