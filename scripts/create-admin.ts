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

async function createAdminUser() {
  const client = new MongoClient(MONGO_URI!);
  
  try {
    await client.connect();
    const db = client.db();
    
    // Get admin details from command line or use defaults
    const email = process.argv[2] || "admin@eresto.com";
    const password = process.argv[3] || "admin123";
    const name = process.argv[4] || "Admin User";
    
    console.log("🔐 Creating admin user...\n");
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`Name: ${name}\n`);
    
    // Check if user already exists
    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      console.log("⚠️  User already exists with this email!");
      console.log("   You can login with the existing credentials.");
      process.exit(0);
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create admin user
    const result = await db.collection("users").insertOne({
      email,
      password: hashedPassword,
      name,
      role: "ADMIN",
      createdAt: new Date(),
      lastLogin: new Date(),
    });
    
    console.log("✅ Admin user created successfully!");
    console.log(`\n📋 Login Credentials:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`\n🌐 Access the admin dashboard at:`);
    console.log(`   http://localhost:3000/login`);
    console.log(`\n💡 After login, you'll be redirected to:`);
    console.log(`   http://localhost:3000/dashboard`);
    
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error creating admin user:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

createAdminUser();

