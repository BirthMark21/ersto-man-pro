import { config } from "dotenv";
import { resolve } from "path";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcrypt";

// Load environment variables
config({ path: resolve(process.cwd(), ".env.local") });

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not set in .env.local file!");
  process.exit(1);
}

async function seedDatabase() {
  const client = new MongoClient(MONGO_URI!);
  
  try {
    await client.connect();
    const db = client.db();
    
    console.log("🌱 Starting database seeding...\n");
    
    // ============================================
    // 1. USERS (at least 5 with different roles)
    // ============================================
    console.log("👥 Seeding Users...");
    const users = [
      {
        name: "Admin User",
        email: "admin@eresto.com",
        password: await bcrypt.hash("admin123", 10),
        role: "ADMIN",
        createdAt: new Date(),
        lastLogin: new Date(),
      },
      {
        name: "Kitchen Manager",
        email: "kitchen@eresto.com",
        password: await bcrypt.hash("kitchen123", 10),
        role: "KITCHEN",
        createdAt: new Date(),
        lastLogin: new Date(),
      },
      {
        name: "Front of House Manager",
        email: "fb@eresto.com",
        password: await bcrypt.hash("fb123", 10),
        role: "FB",
        createdAt: new Date(),
        lastLogin: new Date(),
      },
      {
        name: "Marketing Manager",
        email: "marketing@eresto.com",
        password: await bcrypt.hash("marketing123", 10),
        role: "MARKETING",
        createdAt: new Date(),
        lastLogin: new Date(),
      },
      {
        name: "Finance Manager",
        email: "finance@eresto.com",
        password: await bcrypt.hash("finance123", 10),
        role: "FINANCE",
        createdAt: new Date(),
        lastLogin: new Date(),
      },
    ];
    
    // Check for existing users and only insert new ones
    const existingUsers = await db.collection("users").find({}).toArray();
    const existingEmails = new Set(existingUsers.map(u => u.email));
    const newUsers = users.filter(u => !existingEmails.has(u.email));
    
    let userIds: any[] = [];
    if (newUsers.length > 0) {
      const userResults = await db.collection("users").insertMany(newUsers);
      userIds = Object.values(userResults.insertedIds);
      console.log(`✅ Created ${newUsers.length} new users (${users.length - newUsers.length} already existed)`);
    } else {
      console.log(`⚠️  All ${users.length} users already exist, using existing users`);
      // Get existing user IDs
      const allUsers = await db.collection("users").find({ email: { $in: users.map(u => u.email) } }).toArray();
      userIds = allUsers.map(u => u._id);
    }
    
    // If we don't have enough users, get all users from database
    if (userIds.length < users.length) {
      const allUsers = await db.collection("users").find({}).limit(5).toArray();
      userIds = allUsers.map(u => u._id);
    }
    
    // ============================================
    // 2. ITEM CATEGORIES (at least 5)
    // ============================================
    console.log("\n📦 Seeding Item Categories...");
    const itemCategories = [
      {
        name: "Main Courses",
        description: "Hearty main dishes and entrees",
        type: "FOOD",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Appetizers",
        description: "Starters and small plates",
        type: "FOOD",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Desserts",
        description: "Sweet treats and desserts",
        type: "FOOD",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Soft Drinks",
        description: "Non-alcoholic beverages",
        type: "DRINK",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Hot Beverages",
        description: "Coffee, tea, and hot drinks",
        type: "DRINK",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Fruits and Vegetables",
        description: "Fresh fruits and vegetable dishes",
        type: "FOOD",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing categories
    const existingCategories = await db.collection("itemcategories").find({}).toArray();
    const existingCategoryNames = new Set(existingCategories.map(c => c.name));
    const newCategories = itemCategories.filter(c => !existingCategoryNames.has(c.name));
    
    let categoryIds: any[] = [];
    if (newCategories.length > 0) {
      const categoryResults = await db.collection("itemcategories").insertMany(newCategories);
      const newCategoryIds = Object.values(categoryResults.insertedIds);
      // Get all categories (new + existing) in the order we need them
      const allCategories = await db.collection("itemcategories").find({}).toArray();
      // Map category names to IDs to ensure correct order
      const categoryMap = new Map(allCategories.map(c => [c.name, c._id]));
      categoryIds = itemCategories.map(cat => categoryMap.get(cat.name)).filter(id => id !== undefined);
    } else {
      console.log(`⚠️  All ${itemCategories.length} item categories already exist, using existing ones`);
      const allCategories = await db.collection("itemcategories").find({}).toArray();
      // Map category names to IDs to ensure correct order
      const categoryMap = new Map(allCategories.map(c => [c.name, c._id]));
      categoryIds = itemCategories.map(cat => categoryMap.get(cat.name)).filter(id => id !== undefined);
    }
    
    // Ensure we have at least 6 category IDs
    if (categoryIds.length < 6) {
      const allCategories = await db.collection("itemcategories").find({}).limit(6).toArray();
      categoryIds = allCategories.map(c => c._id);
    }
    
    // Validate we have enough category IDs
    if (categoryIds.length < 6) {
      throw new Error(`Not enough category IDs. Expected 6, got ${categoryIds.length}`);
    }
    
    // Log category IDs for debugging
    console.log(`   Category IDs: ${categoryIds.map(id => id.toString()).join(', ')}`);
    
    // ============================================
    // 3. STOCK CATEGORIES (at least 5)
    // ============================================
    console.log("\n📋 Seeding Stock Categories...");
    const stockCategories = [
      {
        name: "Vegetables",
        description: "Fresh vegetables and produce",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Meat & Poultry",
        description: "Fresh meat and poultry products",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Dairy Products",
        description: "Milk, cheese, and dairy items",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Beverages",
        description: "Drinks and beverages",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Spices & Condiments",
        description: "Spices, herbs, and condiments",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing stock categories
    const existingStockCategories = await db.collection("stockcategories").find({}).toArray();
    const existingStockCategoryNames = new Set(existingStockCategories.map(c => c.name));
    const newStockCategories = stockCategories.filter(c => !existingStockCategoryNames.has(c.name));
    
    let stockCategoryIds: any[] = [];
    if (newStockCategories.length > 0) {
      const stockCategoryResults = await db.collection("stockcategories").insertMany(newStockCategories);
      const newStockCategoryIds = Object.values(stockCategoryResults.insertedIds);
      // Get all stock categories (new + existing) in the order we need them
      const allStockCategories = await db.collection("stockcategories").find({}).toArray();
      // Map category names to IDs to ensure correct order
      const stockCategoryMap = new Map(allStockCategories.map(c => [c.name, c._id]));
      stockCategoryIds = stockCategories.map(cat => stockCategoryMap.get(cat.name)).filter(id => id !== undefined);
    } else {
      console.log(`⚠️  All ${stockCategories.length} stock categories already exist, using existing ones`);
      const allStockCategories = await db.collection("stockcategories").find({}).toArray();
      // Map category names to IDs to ensure correct order
      const stockCategoryMap = new Map(allStockCategories.map(c => [c.name, c._id]));
      stockCategoryIds = stockCategories.map(cat => stockCategoryMap.get(cat.name)).filter(id => id !== undefined);
    }
    
    // Ensure we have exactly 5 stock category IDs
    if (stockCategoryIds.length < 5) {
      const allStockCategories = await db.collection("stockcategories").find({}).limit(5).toArray();
      stockCategoryIds = allStockCategories.map(c => c._id);
    }
    
    // Validate we have enough stock category IDs
    if (stockCategoryIds.length < 5) {
      throw new Error(`Not enough stock category IDs. Expected 5, got ${stockCategoryIds.length}`);
    }
    
    // ============================================
    // 4. STOCKS (at least 5)
    // ============================================
    console.log("\n📦 Seeding Stocks...");
    const stocks = [
      {
        name: "Tomatoes",
        description: "Fresh red tomatoes",
        categoryId: stockCategoryIds[0].toString(),
        unit: "kg",
        minimumStock: 10,
        currentStock: 25,
        currentUnitPrice: 50,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Chicken Breast",
        description: "Fresh chicken breast",
        categoryId: stockCategoryIds[1].toString(),
        unit: "kg",
        minimumStock: 5,
        currentStock: 15,
        currentUnitPrice: 200,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Milk",
        description: "Fresh whole milk",
        categoryId: stockCategoryIds[2].toString(),
        unit: "liter",
        minimumStock: 20,
        currentStock: 35,
        currentUnitPrice: 45,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Coca Cola",
        description: "Coca Cola soft drink",
        categoryId: stockCategoryIds[3].toString(),
        unit: "bottle",
        minimumStock: 50,
        currentStock: 100,
        currentUnitPrice: 25,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Black Pepper",
        description: "Ground black pepper",
        categoryId: stockCategoryIds[4].toString(),
        unit: "g",
        minimumStock: 500,
        currentStock: 1000,
        currentUnitPrice: 2,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing stocks
    const existingStocks = await db.collection("stocks").find({}).toArray();
    const existingStockMap = new Map(existingStocks.map(s => [s.name, s._id]));
    const newStocks = stocks.filter(s => !existingStockMap.has(s.name));
    
    let stockIds: any[] = [];
    
    // Insert new stocks if any
    if (newStocks.length > 0) {
      const stockResults = await db.collection("stocks").insertMany(newStocks);
      const newStockIds = Object.values(stockResults.insertedIds);
      console.log(`✅ Created ${newStocks.length} new stocks (${stocks.length - newStocks.length} already existed)`);
      
      // Create a map of new stocks by name to their IDs
      const newStockMap = new Map(newStocks.map((s, idx) => [s.name, newStockIds[idx]]));
      
      // Combine existing and new stocks in the correct order
      stockIds = stocks.map(stock => {
        if (existingStockMap.has(stock.name)) {
          return existingStockMap.get(stock.name);
        } else {
          return newStockMap.get(stock.name);
        }
      }).filter(id => id !== undefined);
    } else {
      console.log(`⚠️  All ${stocks.length} stocks already exist, using existing ones`);
      // Get all stocks in the order we need them
      stockIds = stocks.map(stock => existingStockMap.get(stock.name)).filter(id => id !== undefined);
    }
    
    // Ensure we have exactly 5 stock IDs
    if (stockIds.length < 5) {
      // If we still don't have 5, get any 5 stocks from database
      const allStocks = await db.collection("stocks").find({}).limit(5).toArray();
      stockIds = allStocks.map(s => s._id);
    }
    
    // ============================================
    // 5. ITEMS (at least 5)
    // ============================================
    console.log("\n🍽️ Seeding Items...");
    
    // Validate categoryIds before creating items
    if (!categoryIds || categoryIds.length < 6) {
      throw new Error(`Invalid categoryIds. Expected 6, got ${categoryIds?.length || 0}. Category IDs: ${categoryIds?.map(id => id?.toString()).join(', ') || 'none'}`);
    }
    
    // Validate stockIds before creating items
    if (!stockIds || stockIds.length < 5) {
      throw new Error(`Invalid stockIds. Expected 5, got ${stockIds?.length || 0}. Stock IDs: ${stockIds?.map(id => id?.toString()).join(', ') || 'none'}`);
    }
    
    const items = [
      {
        name: "Grilled Chicken",
        description: "Tender grilled chicken breast with herbs",
        categoryId: categoryIds[0].toString(),
        price: 250,
        requiredStock: [
          { stockId: stockIds[1].toString(), quantity: 0.3 },
          { stockId: stockIds[4].toString(), quantity: 5 },
        ],
        nutritionalInfo: {
          calories: 350,
          protein: 45,
          carbohydrates: 5,
          fat: 12,
        },
        preparationTime: 20,
        isActive: true,
        isFeatured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Caesar Salad",
        description: "Fresh romaine lettuce with caesar dressing",
        categoryId: categoryIds[0].toString(), // Using Main Courses category
        price: 120,
        requiredStock: [
          { stockId: stockIds[0].toString(), quantity: 0.2 },
        ],
        nutritionalInfo: {
          calories: 180,
          protein: 8,
          carbohydrates: 12,
          fat: 10,
        },
        preparationTime: 10,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Chocolate Cake",
        description: "Rich chocolate layer cake",
        categoryId: categoryIds[2].toString(),
        price: 150,
        requiredStock: [
          { stockId: stockIds[2].toString(), quantity: 0.2 },
        ],
        nutritionalInfo: {
          calories: 450,
          protein: 6,
          carbohydrates: 65,
          fat: 18,
        },
        preparationTime: 5,
        isActive: true,
        isFeatured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "French Fries",
        description: "Crispy golden french fries",
        categoryId: categoryIds[1].toString(),
        price: 80,
        requiredStock: [],
        preparationTime: 15,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Coca Cola",
        description: "Chilled coca cola soft drink",
        categoryId: categoryIds[3].toString(),
        price: 30,
        requiredStock: [
          { stockId: stockIds[3].toString(), quantity: 1 },
        ],
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Fresh Fruit Salad",
        description: "Mixed seasonal fruits with honey dressing",
        categoryId: categoryIds[5].toString(), // Fruits and Vegetables
        price: 95,
        requiredStock: [
          { stockId: stockIds[0].toString(), quantity: 0.3 }, // Tomatoes (used as fruit)
        ],
        nutritionalInfo: {
          calories: 120,
          protein: 2,
          carbohydrates: 28,
          fat: 0.5,
        },
        preparationTime: 8,
        isActive: true,
        isFeatured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Vegetable Stir Fry",
        description: "Fresh mixed vegetables stir-fried with garlic and soy sauce",
        categoryId: categoryIds[5].toString(), // Fruits and Vegetables
        price: 110,
        requiredStock: [
          { stockId: stockIds[0].toString(), quantity: 0.4 }, // Tomatoes
        ],
        nutritionalInfo: {
          calories: 150,
          protein: 5,
          carbohydrates: 20,
          fat: 6,
        },
        preparationTime: 12,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Avocado Toast",
        description: "Smashed avocado on toasted bread with lemon and herbs",
        categoryId: categoryIds[5].toString(), // Fruits and Vegetables
        price: 85,
        requiredStock: [],
        nutritionalInfo: {
          calories: 280,
          protein: 8,
          carbohydrates: 25,
          fat: 18,
        },
        preparationTime: 10,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Fresh Orange Juice",
        description: "Freshly squeezed orange juice, served chilled",
        categoryId: categoryIds[5].toString(), // Fruits and Vegetables
        price: 55,
        requiredStock: [],
        nutritionalInfo: {
          calories: 110,
          protein: 2,
          carbohydrates: 26,
          fat: 0.5,
        },
        preparationTime: 5,
        isActive: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Garden Salad",
        description: "Mixed greens with cucumber, carrots, and cherry tomatoes",
        categoryId: categoryIds[5].toString(), // Fruits and Vegetables
        price: 75,
        requiredStock: [
          { stockId: stockIds[0].toString(), quantity: 0.25 }, // Tomatoes
        ],
        nutritionalInfo: {
          calories: 90,
          protein: 3,
          carbohydrates: 15,
          fat: 2,
        },
        preparationTime: 7,
        isActive: true,
        isFeatured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing items
    const existingItems = await db.collection("items").find({}).toArray();
    const existingItemMap = new Map(existingItems.map(i => [i.name, i._id]));
    const newItems = items.filter(i => !existingItemMap.has(i.name));
    
    let itemIds: any[] = [];
    
    // Insert new items if any
    if (newItems.length > 0) {
      const itemResults = await db.collection("items").insertMany(newItems);
      const newItemIds = Object.values(itemResults.insertedIds);
      console.log(`✅ Created ${newItems.length} new items (${items.length - newItems.length} already existed)`);
      
      // Create a map of new items by name to their IDs
      const newItemMap = new Map(newItems.map((item, idx) => [item.name, newItemIds[idx]]));
      
      // Combine existing and new items in the correct order
      itemIds = items.map(item => {
        if (existingItemMap.has(item.name)) {
          return existingItemMap.get(item.name);
        } else {
          return newItemMap.get(item.name);
        }
      }).filter(id => id !== undefined);
    } else {
      console.log(`⚠️  All ${items.length} items already exist, using existing ones`);
      // Get all items in the order we need them
      itemIds = items.map(item => existingItemMap.get(item.name)).filter(id => id !== undefined);
    }
    
    // Ensure we have at least 10 item IDs (5 original + 5 new)
    if (itemIds.length < 10) {
      // If we still don't have 10, get any 10 items from database
      const allItems = await db.collection("items").find({}).limit(10).toArray();
      itemIds = allItems.map(i => i._id);
    }
    
    // ============================================
    // 6. WAITRESSES (at least 5)
    // ============================================
    console.log("\n👩‍💼 Seeding Waitresses...");
    const waitresses = [
      {
        name: "Sarah Johnson",
        phone: "+251911234567",
        shift: "Morning",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Emily Davis",
        phone: "+251911234568",
        shift: "Evening",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Maria Garcia",
        phone: "+251911234569",
        shift: "Full Day",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Lisa Anderson",
        phone: "+251911234570",
        shift: "Morning",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing waitresses
    const existingWaitresses = await db.collection("waitresses").find({}).toArray();
    const existingWaitressMap = new Map(existingWaitresses.map(w => [w.phone, w._id]));
    const newWaitresses = waitresses.filter(w => !existingWaitressMap.has(w.phone));
    
    let waitressIds: any[] = [];
    
    // Insert new waitresses if any
    if (newWaitresses.length > 0) {
      const waitressResults = await db.collection("waitresses").insertMany(newWaitresses);
      const newWaitressIds = Object.values(waitressResults.insertedIds);
      console.log(`✅ Created ${newWaitresses.length} new waitresses (${waitresses.length - newWaitresses.length} already existed)`);
      
      // Create a map of new waitresses by phone to their IDs
      const newWaitressMap = new Map(newWaitresses.map((w, idx) => [w.phone, newWaitressIds[idx]]));
      
      // Combine existing and new waitresses in the correct order
      waitressIds = waitresses.map(waitress => {
        if (existingWaitressMap.has(waitress.phone)) {
          return existingWaitressMap.get(waitress.phone);
        } else {
          return newWaitressMap.get(waitress.phone);
        }
      }).filter(id => id !== undefined);
    } else {
      console.log(`⚠️  All ${waitresses.length} waitresses already exist, using existing ones`);
      // Get all waitresses in the order we need them
      waitressIds = waitresses.map(waitress => existingWaitressMap.get(waitress.phone)).filter(id => id !== undefined);
    }
    
    // Ensure we have at least 4 waitress IDs
    if (waitressIds.length < 4) {
      // If we still don't have 4, get any 4 waitresses from database
      const allWaitresses = await db.collection("waitresses").find({}).limit(4).toArray();
      waitressIds = allWaitresses.map(w => w._id);
    }
    
    // ============================================
    // 7. ORDERS (at least 5)
    // ============================================
    console.log("\n📋 Seeding Orders...");
    const orders = [
      {
        orderNumber: "ORD-001",
        tableNumber: "T-01",
        waiterId: waitressIds[0].toString(),
        numberOfGuests: 2,
        items: [
          {
            itemId: itemIds[0].toString(),
            quantity: 2,
            unitPrice: 250,
            subtotal: 500,
            status: "SERVED",
          },
          {
            itemId: itemIds[4].toString(), // Coca Cola
            quantity: 2,
            unitPrice: 30,
            subtotal: 60,
            status: "SERVED",
          },
        ],
        status: "COMPLETED",
        totalAmount: 560,
        discount: 0,
        tax: 84,
        finalAmount: 644,
        paymentMethod: "CARD",
        isActive: true,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        orderNumber: "ORD-002",
        tableNumber: "T-05",
        waiterId: waitressIds[1].toString(),
        numberOfGuests: 4,
        items: [
          {
            itemId: itemIds[1].toString(),
            quantity: 2,
            unitPrice: 120,
            subtotal: 240,
            status: "READY",
          },
          {
            itemId: itemIds[0].toString(),
            quantity: 3,
            unitPrice: 250,
            subtotal: 750,
            status: "PREPARING",
          },
        ],
        status: "PREPARING",
        totalAmount: 990,
        discount: 50,
        tax: 141,
        finalAmount: 1081,
        paymentMethod: "CASH",
        isActive: true,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        updatedAt: new Date(),
      },
      {
        orderNumber: "ORD-003",
        tableNumber: "T-03",
        waiterId: waitressIds[2].toString(),
        numberOfGuests: 1,
        items: [
          {
            itemId: itemIds[2].toString(),
            quantity: 1,
            unitPrice: 150,
            subtotal: 150,
            status: "PENDING",
          },
          {
            itemId: itemIds[4].toString(), // Coca Cola
            quantity: 1,
            unitPrice: 30,
            subtotal: 30,
            status: "PENDING",
          },
        ],
        status: "PENDING",
        totalAmount: 180,
        discount: 0,
        tax: 27,
        finalAmount: 207,
        paymentMethod: "MOBILE_PAYMENT",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        orderNumber: "ORD-004",
        tableNumber: "T-08",
        waiterId: waitressIds[3].toString(),
        numberOfGuests: 3,
        items: [
          {
            itemId: itemIds[3].toString(),
            quantity: 2,
            unitPrice: 80,
            subtotal: 160,
            status: "SERVED",
          },
          {
            itemId: itemIds[4].toString(),
            quantity: 3,
            unitPrice: 30,
            subtotal: 90,
            status: "SERVED",
          },
        ],
        status: "COMPLETED",
        totalAmount: 250,
        discount: 0,
        tax: 37.5,
        finalAmount: 287.5,
        paymentMethod: "CARD",
        isActive: true,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        orderNumber: "ORD-005",
        tableNumber: "T-12",
        waiterId: waitressIds[3].toString(), // Use last waitress (Lisa Anderson)
        numberOfGuests: 2,
        items: [
          {
            itemId: itemIds[0].toString(),
            quantity: 1,
            unitPrice: 250,
            subtotal: 250,
            status: "CONFIRMED",
          },
          {
            itemId: itemIds[1].toString(),
            quantity: 1,
            unitPrice: 120,
            subtotal: 120,
            status: "CONFIRMED",
          },
        ],
        status: "CONFIRMED",
        totalAmount: 370,
        discount: 20,
        tax: 52.5,
        finalAmount: 402.5,
        paymentMethod: "CARD",
        specialRequirements: "No spicy food",
        isActive: true,
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing orders
    const existingOrders = await db.collection("orders").find({}).toArray();
    const existingOrderNumbers = new Set(existingOrders.map(o => o.orderNumber));
    const newOrders = orders.filter(o => !existingOrderNumbers.has(o.orderNumber));
    
    if (newOrders.length > 0) {
      await db.collection("orders").insertMany(newOrders);
      console.log(`✅ Created ${newOrders.length} new orders (${orders.length - newOrders.length} already existed)`);
    } else {
      console.log(`⚠️  All ${orders.length} orders already exist`);
    }
    
    // ============================================
    // 8. DELIVERY ORDERS (at least 5)
    // ============================================
    console.log("\n🚚 Seeding Delivery Orders...");
    const deliveryOrders = [
      {
        Userid: userIds[0].toString(), // Using admin user as customer
        orderNumber: "DEL-001",
        deliveryAddress: "Bole Sub-city, Addis Ababa, Ethiopia",
        note: "Please ring the doorbell",
        items: [
          {
            itemId: itemIds[0].toString(),
            quantity: 2,
            unitPrice: 250,
            subtotal: 500,
            status: "SERVED",
          },
        ],
        status: "COMPLETED",
        totalAmount: 500,
        discount: 0,
        tax: 75,
        finalAmount: 575,
        paymentMethod: "MOBILE_PAYMENT",
        isActive: true,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        Userid: userIds[0].toString(),
        orderNumber: "DEL-002",
        deliveryAddress: "Megenagna, Addis Ababa, Ethiopia",
        note: "Call when you arrive",
        items: [
          {
            itemId: itemIds[1].toString(),
            quantity: 1,
            unitPrice: 120,
            subtotal: 120,
            status: "PREPARING",
          },
          {
            itemId: itemIds[4].toString(),
            quantity: 2,
            unitPrice: 30,
            subtotal: 60,
            status: "PREPARING",
          },
        ],
        status: "PREPARING",
        totalAmount: 180,
        discount: 10,
        tax: 25.5,
        finalAmount: 195.5,
        paymentMethod: "CARD",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        Userid: userIds[0].toString(),
        orderNumber: "DEL-003",
        deliveryAddress: "Cazanchise, Addis Ababa, Ethiopia",
        items: [
          {
            itemId: itemIds[2].toString(),
            quantity: 1,
            unitPrice: 150,
            subtotal: 150,
            status: "PENDING",
          },
        ],
        status: "PENDING",
        totalAmount: 150,
        discount: 0,
        tax: 22.5,
        finalAmount: 172.5,
        paymentMethod: "CASH",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        Userid: userIds[0].toString(),
        orderNumber: "DEL-004",
        deliveryAddress: "Piassa, Addis Ababa, Ethiopia",
        note: "Leave at reception",
        items: [
          {
            itemId: itemIds[3].toString(),
            quantity: 3,
            unitPrice: 80,
            subtotal: 240,
            status: "READY",
          },
          {
            itemId: itemIds[4].toString(),
            quantity: 3,
            unitPrice: 30,
            subtotal: 90,
            status: "READY",
          },
        ],
        status: "PICKUP",
        totalAmount: 330,
        discount: 15,
        tax: 47.25,
        finalAmount: 362.25,
        paymentMethod: "MOBILE_PAYMENT",
        isActive: true,
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
        updatedAt: new Date(),
      },
      {
        Userid: userIds[0].toString(),
        orderNumber: "DEL-005",
        deliveryAddress: "22 Mazoria, Addis Ababa, Ethiopia",
        items: [
          {
            itemId: itemIds[0].toString(),
            quantity: 1,
            unitPrice: 250,
            subtotal: 250,
            status: "CONFIRMED",
          },
          {
            itemId: itemIds[4].toString(), // Coca Cola
            quantity: 2,
            unitPrice: 30,
            subtotal: 60,
            status: "CONFIRMED",
          },
        ],
        status: "CONFIRMED",
        totalAmount: 310,
        discount: 0,
        tax: 46.5,
        finalAmount: 356.5,
        paymentMethod: "CARD",
        isActive: true,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing delivery orders
    const existingDeliveryOrders = await db.collection("deliveryorders").find({}).toArray();
    const existingDeliveryOrderNumbers = new Set(existingDeliveryOrders.map(d => d.orderNumber));
    const newDeliveryOrders = deliveryOrders.filter(d => !existingDeliveryOrderNumbers.has(d.orderNumber));
    
    if (newDeliveryOrders.length > 0) {
      await db.collection("deliveryorders").insertMany(newDeliveryOrders);
      console.log(`✅ Created ${newDeliveryOrders.length} new delivery orders (${deliveryOrders.length - newDeliveryOrders.length} already existed)`);
    } else {
      console.log(`⚠️  All ${deliveryOrders.length} delivery orders already exist`);
    }
    
    // ============================================
    // 9. BLOGS (at least 5)
    // ============================================
    console.log("\n📝 Seeding Blogs...");
    const blogs = [
      {
        title: "Welcome to EResto - Your Favorite Restaurant",
        content: "We are excited to welcome you to EResto! Our restaurant offers the finest cuisine with fresh ingredients and exceptional service. Join us for an unforgettable dining experience.",
        category: "NEWS",
        tags: ["restaurant", "welcome", "news"],
        isActive: true,
        publishedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
      {
        title: "New Menu Items - Summer Specials",
        content: "Discover our new summer menu featuring fresh seasonal ingredients. From light salads to grilled specialties, we have something for everyone. Don't miss our chef's special recommendations!",
        category: "PROMOTION",
        tags: ["menu", "summer", "specials", "promotion"],
        isActive: true,
        publishedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Cooking Class Event - Learn from Our Chefs",
        content: "Join us for an exclusive cooking class where our master chefs will teach you how to prepare some of our signature dishes. Limited seats available. Book now!",
        category: "EVENTS",
        tags: ["cooking", "class", "event", "chef"],
        isActive: true,
        publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Healthy Eating Tips from Our Nutritionist",
        content: "Our certified nutritionist shares valuable tips on maintaining a healthy diet while enjoying restaurant meals. Learn about balanced nutrition and make informed choices.",
        category: "COURSE",
        tags: ["health", "nutrition", "tips", "wellness"],
        isActive: true,
        publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Customer Appreciation Week - Special Discounts",
        content: "To thank our loyal customers, we're offering special discounts all week long! Enjoy 20% off on selected items. Valid until the end of the month.",
        category: "PROMOTION",
        tags: ["discount", "promotion", "appreciation", "special"],
        isActive: true,
        publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
    ];
    
    // Check for existing blogs
    const existingBlogs = await db.collection("blogs").find({}).toArray();
    const existingBlogTitles = new Set(existingBlogs.map(b => b.title));
    const newBlogs = blogs.filter(b => !existingBlogTitles.has(b.title));
    
    if (newBlogs.length > 0) {
      await db.collection("blogs").insertMany(newBlogs);
      console.log(`✅ Created ${newBlogs.length} new blogs (${blogs.length - newBlogs.length} already existed)`);
    } else {
      console.log(`⚠️  All ${blogs.length} blogs already exist`);
    }
    
    // ============================================
    // 10. FEEDBACKS (at least 5)
    // ============================================
    console.log("\n💬 Seeding Feedbacks...");
    const feedbacks = [
      {
        fullName: "Michael Smith",
        message: "Excellent food and service! The grilled chicken was perfectly cooked. Will definitely come back.",
        visibility: "PUBLIC",
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        fullName: "Jennifer Brown",
        message: "Great atmosphere and friendly staff. The dessert selection is amazing!",
        visibility: "PUBLIC",
        createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      },
      {
        fullName: "David Lee",
        message: "Good food but service was a bit slow during peak hours. Overall good experience.",
        visibility: "PRIVATE",
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        fullName: "Sarah Martinez",
        message: "The Caesar salad was fresh and delicious. Love the healthy options on the menu!",
        visibility: "PUBLIC",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        fullName: "Robert Taylor",
        message: "Prices are reasonable and food quality is excellent. Highly recommended!",
        visibility: "PUBLIC",
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    ];
    
    // Check for existing feedbacks (insert all as they may have same names)
    const existingFeedbacksCount = await db.collection("feedbacks").countDocuments();
    const newFeedbacks = existingFeedbacksCount < 5 ? feedbacks.slice(0, 5 - existingFeedbacksCount) : [];
    
    if (newFeedbacks.length > 0) {
      await db.collection("feedbacks").insertMany(newFeedbacks);
      console.log(`✅ Created ${newFeedbacks.length} new feedbacks (${existingFeedbacksCount} already existed)`);
    } else {
      console.log(`⚠️  Already have ${existingFeedbacksCount} feedbacks (target: 5)`);
    }
    
    // ============================================
    // 11. EXPENSES (at least 5)
    // ============================================
    console.log("\n💰 Seeding Expenses...");
    const expenses = [
      {
        title: "Monthly Food Supplies",
        description: "Purchase of vegetables, meat, and dairy products",
        amount: 50000,
        category: "Food and Beverage Supplies",
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        tags: ["supplies", "monthly"],
        recurring: true,
        frequency: "Monthly",
        createdBy: userIds[4], // Finance Manager
        status: "Paid",
        priority: "High",
        notes: "Regular monthly purchase",
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Kitchen Equipment Maintenance",
        description: "Repair and maintenance of kitchen equipment",
        amount: 15000,
        category: "Kitchen Equipment Maintenance",
        date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        tags: ["maintenance", "equipment"],
        recurring: false,
        createdBy: userIds[4],
        status: "Paid",
        priority: "Medium",
        notes: "Oven and refrigerator maintenance",
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Staff Salaries - Kitchen",
        description: "Monthly salaries for kitchen staff",
        amount: 80000,
        category: "Chef and Kitchen Staff Salaries",
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        tags: ["salaries", "staff"],
        recurring: true,
        frequency: "Monthly",
        createdBy: userIds[4],
        status: "Paid",
        priority: "Critical",
        notes: "Regular monthly payment",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Utility Bills - Electricity",
        description: "Monthly electricity bill",
        amount: 12000,
        category: "Utility Costs",
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        tags: ["utilities", "electricity"],
        recurring: true,
        frequency: "Monthly",
        createdBy: userIds[4],
        status: "Paid",
        priority: "High",
        notes: "Electricity consumption for the month",
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Marketing Campaign - Social Media",
        description: "Social media advertising campaign",
        amount: 25000,
        category: "Marketing and Advertising",
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        tags: ["marketing", "advertising", "social-media"],
        recurring: false,
        createdBy: userIds[4],
        status: "Pending",
        priority: "Medium",
        notes: "Facebook and Instagram ads",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
    ];
    
    // Check for existing expenses
    const existingExpenses = await db.collection("expenses").find({}).toArray();
    const existingExpenseTitles = new Set(existingExpenses.map(e => e.title));
    const newExpenses = expenses.filter(e => !existingExpenseTitles.has(e.title));
    
    if (newExpenses.length > 0) {
      await db.collection("expenses").insertMany(newExpenses);
      console.log(`✅ Created ${newExpenses.length} new expenses (${expenses.length - newExpenses.length} already existed)`);
    } else {
      console.log(`⚠️  All ${expenses.length} expenses already exist`);
    }
    
    // ============================================
    // 12. TRAININGS (at least 5)
    // ============================================
    console.log("\n📚 Seeding Trainings...");
    const trainings = [
      {
        title: "Customer Service Excellence",
        description: "Learn how to provide exceptional customer service and handle difficult situations",
        type: "video",
        fileUrl: "https://example.com/training/customer-service.mp4",
        uploadStatus: "completed",
        uploadProgress: 100,
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Food Safety and Hygiene",
        description: "Essential food safety practices and hygiene standards for restaurant staff",
        type: "pdf",
        fileUrl: "https://example.com/training/food-safety.pdf",
        uploadStatus: "completed",
        uploadProgress: 100,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Menu Knowledge Training",
        description: "Comprehensive guide to all menu items, ingredients, and preparation methods",
        type: "text",
        fileUrl: "https://example.com/training/menu-knowledge.txt",
        uploadStatus: "completed",
        uploadProgress: 100,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        title: "POS System Training",
        description: "How to use the point of sale system effectively",
        type: "video",
        fileUrl: "https://example.com/training/pos-system.mp4",
        uploadStatus: "completed",
        uploadProgress: 100,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Wine Pairing Basics",
        description: "Introduction to wine pairing with different dishes",
        type: "audio",
        fileUrl: "https://example.com/training/wine-pairing.mp3",
        uploadStatus: "completed",
        uploadProgress: 100,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    ];
    
    // Check for existing trainings
    const existingTrainings = await db.collection("trainings").find({}).toArray();
    const existingTrainingTitles = new Set(existingTrainings.map(t => t.title));
    const newTrainings = trainings.filter(t => !existingTrainingTitles.has(t.title));
    
    if (newTrainings.length > 0) {
      await db.collection("trainings").insertMany(newTrainings);
      console.log(`✅ Created ${newTrainings.length} new trainings (${trainings.length - newTrainings.length} already existed)`);
    } else {
      console.log(`⚠️  All ${trainings.length} trainings already exist`);
    }
    
    // ============================================
    // 13. CONTENTS (at least 5) - for social media
    // ============================================
    console.log("\n📱 Seeding Contents...");
    const contents = [
      {
        platformName: "Facebook",
        content: "Check out our new summer menu! Fresh ingredients, amazing flavors. Visit us today! #EResto #SummerMenu",
        postType: "text",
        scheduleTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Tomorrow
        status: "Pending",
        retryCount: 0,
        contentValidation: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        platformName: "Instagram",
        content: "Delicious grilled chicken served fresh daily! 🍗✨ #Foodie #EResto #Delicious",
        postType: "image",
        scheduleTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Day after tomorrow
        status: "Pending",
        retryCount: 0,
        contentValidation: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        platformName: "Twitter",
        content: "Join us for our cooking class event this weekend! Learn from our master chefs. Limited seats available!",
        postType: "text",
        scheduleTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        status: "Pending",
        retryCount: 0,
        contentValidation: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        platformName: "Blog",
        content: "Discover the health benefits of our fresh salad options. Made with locally sourced ingredients!",
        postType: "text",
        scheduleTime: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        status: "Pending",
        retryCount: 0,
        contentValidation: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        platformName: "Telegram",
        content: "Special discount this week! 20% off on all main courses. Use code: WEEK20",
        postType: "text",
        scheduleTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        status: "Pending",
        retryCount: 0,
        contentValidation: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing contents
    const existingContentsCount = await db.collection("contents").countDocuments();
    const newContents = existingContentsCount < 5 ? contents.slice(0, 5 - existingContentsCount) : [];
    
    if (newContents.length > 0) {
      await db.collection("contents").insertMany(newContents);
      console.log(`✅ Created ${newContents.length} new contents (${existingContentsCount} already existed)`);
    } else {
      console.log(`⚠️  Already have ${existingContentsCount} contents (target: 5)`);
    }
    
    // ============================================
    // 14. STOCK PURCHASES (at least 5)
    // ============================================
    console.log("\n🛒 Seeding Stock Purchases...");
    const stockPurchases = [
      {
        stockId: stockIds[0].toString(),
        purchaseDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        quantity: 20,
        unitPrice: 45,
        totalAmount: 900,
        supplier: "Fresh Produce Market",
        notes: "Bulk purchase for weekly menu",
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        stockId: stockIds[1].toString(),
        purchaseDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        quantity: 10,
        unitPrice: 190,
        totalAmount: 1900,
        supplier: "Premium Meat Suppliers",
        notes: "Fresh chicken delivery",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        stockId: stockIds[2].toString(),
        purchaseDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        quantity: 30,
        unitPrice: 42,
        totalAmount: 1260,
        supplier: "Dairy Farm Co.",
        notes: "Weekly milk supply",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        stockId: stockIds[3].toString(),
        purchaseDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        quantity: 50,
        unitPrice: 23,
        totalAmount: 1150,
        supplier: "Beverage Distributors",
        notes: "Soft drink restock",
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        stockId: stockIds[4].toString(),
        purchaseDate: new Date(),
        quantity: 500,
        unitPrice: 1.8,
        totalAmount: 900,
        supplier: "Spice Importers",
        notes: "Black pepper restock",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    
    // Check for existing stock purchases
    const existingStockPurchasesCount = await db.collection("stockpurchases").countDocuments();
    const newStockPurchases = existingStockPurchasesCount < 5 ? stockPurchases.slice(0, 5 - existingStockPurchasesCount) : [];
    
    if (newStockPurchases.length > 0) {
      await db.collection("stockpurchases").insertMany(newStockPurchases);
      console.log(`✅ Created ${newStockPurchases.length} new stock purchases (${existingStockPurchasesCount} already existed)`);
    } else {
      console.log(`⚠️  Already have ${existingStockPurchasesCount} stock purchases (target: 5)`);
    }
    
    console.log("\n✨ Database seeding completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Item Categories: ${itemCategories.length}`);
    console.log(`   - Items: ${items.length}`);
    console.log(`   - Stock Categories: ${stockCategories.length}`);
    console.log(`   - Stocks: ${stocks.length}`);
    console.log(`   - Waitresses: ${waitresses.length}`);
    console.log(`   - Orders: ${orders.length}`);
    console.log(`   - Delivery Orders: ${deliveryOrders.length}`);
    console.log(`   - Blogs: ${blogs.length}`);
    console.log(`   - Feedbacks: ${feedbacks.length}`);
    console.log(`   - Expenses: ${expenses.length}`);
    console.log(`   - Trainings: ${trainings.length}`);
    console.log(`   - Contents: ${contents.length}`);
    console.log(`   - Stock Purchases: ${stockPurchases.length}`);
    console.log("\n💡 You can now login and explore the application!");
    console.log("   Admin: admin@eresto.com / admin123");
    
    process.exit(0);
  } catch (error: any) {
    console.error("\n❌ Error seeding database:", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seedDatabase();

