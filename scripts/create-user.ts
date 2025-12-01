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

// Available roles
const VALID_ROLES = [
  "ADMIN",
  "KITCHEN",
  "FB",
  "MARKETING",
  "CUSTOMER",
  "FINANCE",
  "STOCK_MANAGER",
  "POS",
] as const;

type UserRole = typeof VALID_ROLES[number];

function printUsage() {
  console.log("\n📖 Usage:");
  console.log("  npm run create-user <email> <password> <name> <role>");
  console.log("\n📋 Available Roles:");
  VALID_ROLES.forEach((role) => {
    console.log(`  - ${role}`);
  });
  console.log("\n💡 Examples:");
  console.log('  npm run create-user kitchen@eresto.com kitchen123 "Kitchen Manager" KITCHEN');
  console.log('  npm run create-user pos@eresto.com pos123 "POS Staff" POS');
  console.log('  npm run create-user customer@eresto.com customer123 "Customer User" CUSTOMER');
  console.log("\n");
}

async function createUser() {
  const client = new MongoClient(MONGO_URI!);

  try {
    // Get user details from command line arguments
    const email = process.argv[2];
    const password = process.argv[3];
    const name = process.argv[4];
    const role = process.argv[5]?.toUpperCase() as UserRole;

    // Validate arguments
    if (!email || !password || !name || !role) {
      console.error("❌ Missing required arguments!\n");
      printUsage();
      process.exit(1);
    }

    // Validate role
    if (!VALID_ROLES.includes(role)) {
      console.error(`❌ Invalid role: ${role}\n`);
      console.error("Valid roles are:");
      VALID_ROLES.forEach((r) => console.error(`  - ${r}`));
      printUsage();
      process.exit(1);
    }

    await client.connect();
    const db = client.db();

    console.log(`🔐 Creating ${role} user...\n`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`Name: ${name}`);
    console.log(`Role: ${role}\n`);

    // Check if user already exists
    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      console.log("⚠️  User already exists with this email!");
      console.log(`   Current role: ${existingUser.role}`);
      console.log("   You can login with the existing credentials.");
      process.exit(0);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await db.collection("users").insertOne({
      email,
      password: hashedPassword,
      name,
      role,
      createdAt: new Date(),
      lastLogin: new Date(),
    });

    console.log("✅ User created successfully!");
    console.log(`\n📋 Login Credentials:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role: ${role}`);
    console.log(`\n🌐 Access the application at:`);
    console.log(`   http://localhost:3000/login`);
    console.log(`\n💡 After login, you'll be redirected based on your role.`);

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error creating user:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

createUser();

