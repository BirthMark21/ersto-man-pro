# EResto Application Access Guide

This guide explains how to access different parts of the EResto Restaurant Management System.

## 🚀 Quick Start

### 1. Create an Admin User

Run this command to create an admin user:

```bash
npm run create-admin
```

Or with custom credentials:

```bash
npm run create-admin admin@example.com mypassword123 "Admin Name"
```

**Default Admin Credentials:**
- Email: `admin@eresto.com`
- Password: `admin123`

### 2. Start the Application

```bash
npm run dev
```

The app will be available at: `http://localhost:3000`

---

## 🔐 Authentication & Access

### Login Page
- **URL**: `http://localhost:3000/login`
- **Access**: Public (anyone can access)
- **Features**: 
  - Email/Password login
  - Google OAuth login
  - Remember me option

### After Login
- Users are automatically redirected to `/dashboard`
- Access depends on user role

---

## 📊 Admin Dashboard & Routes

### Main Dashboard
- **URL**: `http://localhost:3000/dashboard`
- **Access**: All authenticated users (role-based content)
- **Features**: Main dashboard with statistics and overview

### Admin-Only Routes

These routes require **ADMIN** role:

#### 1. Items Management
- **URL**: `http://localhost:3000/items`
- **Features**: Manage menu items, prices, categories

#### 2. Item Categories
- **URL**: `http://localhost:3000/items/catagory`
- **Features**: Manage item categories (FOOD, DRINK, OTHER)

#### 3. Orders Management
- **URL**: `http://localhost:3000/orders`
- **Features**: View and manage table orders

#### 4. Stock Management
- **URL**: `http://localhost:3000/stock`
- **Features**: Manage inventory and stock levels

#### 5. Stock Categories
- **URL**: `http://localhost:3000/stock/category`
- **Features**: Manage stock categories

#### 6. Sales Reports
- **URL**: `http://localhost:3000/sales`
- **Features**: View sales reports and analytics

#### 7. Expenses
- **URL**: `http://localhost:3000/expenses`
- **Features**: Track and manage expenses

#### 8. Feedback Management
- **URL**: `http://localhost:3000/feedback`
- **Features**: View and manage customer feedback

#### 9. Blog Management
- **URL**: `http://localhost:3000/blog`
- **Features**: Create and manage blog posts

#### 10. Content Management
- **URL**: `http://localhost:3000/contents`
- **Features**: Manage social media content

---

## 👥 Role-Based Access

### Available User Roles

1. **ADMIN** - Full access to all features
2. **KITCHEN** - Kitchen operations
3. **FB** - Front of house operations
4. **MARKETING** - Marketing and content
5. **CUSTOMER** - Customer-facing features
6. **FINANCE** - Financial operations
7. **STOCK_MANAGER** - Stock management
8. **POS** - Point of sale operations

### Role-Specific Routes

#### KITCHEN Role
- Dashboard: `/dashboard`
- Orders: `/orders`
- Training: `/training`

#### FB (Front of House) Role
- Dashboard: `/dashboard`
- POS: `/pos`
- Orders: `/orders`
- Training: `/training`

#### MARKETING Role
- Dashboard: `/dashboard`
- Blog: `/blog`
- Contents: `/contents`
- Training: `/training`

#### FINANCE Role
- Dashboard: `/dashboard`
- Expenses: `/expenses`
- Sales: `/sales`
- Training: `/training`

#### STOCK_MANAGER Role
- Dashboard: `/dashboard`
- Stock: `/stock`
- Stock Categories: `/stock/category`
- Training: `/training`

#### CUSTOMER Role
- Dashboard: `/dashboard` (limited view)
- Menu: `/menu`
- Orders: (view own orders)

---

## 🌐 Public Routes (No Login Required)

### Home Page
- **URL**: `http://localhost:3000/`
- **Access**: Public

### About Page
- **URL**: `http://localhost:3000/about`
- **Access**: Public

### Menu Page
- **URL**: `http://localhost:3000/menu`
- **Access**: Public (view menu items)

### Blogs Page
- **URL**: `http://localhost:3000/blogs`
- **Access**: Public (view blog posts)

### Contact Page
- **URL**: `http://localhost:3000/contact`
- **Access**: Public

---

## 🔧 Common Routes

### POS (Point of Sale)
- **URL**: `http://localhost:3000/pos`
- **Access**: FB, POS roles

### Training
- **URL**: `http://localhost:3000/training`
- **Access**: All authenticated users

### Waitress Management
- **URL**: `http://localhost:3000/waitress`
- **Access**: ADMIN, FB roles

### Delivery Orders
- **URL**: `http://localhost:3000/delivery` (if exists)
- **Access**: ADMIN, FB roles

---

## 📝 Creating Users with Different Roles

### Using the Admin API

You can create users with different roles using the API endpoint:

**Endpoint**: `POST /api/auth/register/admin`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "User Name",
  "role": "KITCHEN"
}
```

**Available Roles**:
- `ADMIN`
- `KITCHEN`
- `FB`
- `MARKETING`
- `CUSTOMER`
- `FINANCE`
- `STOCK_MANAGER`
- `POS`

### Example using curl:

```bash
curl -X POST http://localhost:3000/api/auth/register/admin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "kitchen@eresto.com",
    "password": "kitchen123",
    "name": "Kitchen Manager",
    "role": "KITCHEN"
  }'
```

---

## 🎯 Quick Access Summary

### For First Time Setup:

1. **Create Admin User**:
   ```bash
   npm run create-admin
   ```

2. **Start Server**:
   ```bash
   npm run dev
   ```

3. **Login**:
   - Go to: `http://localhost:3000/login`
   - Email: `admin@eresto.com`
   - Password: `admin123`

4. **Access Dashboard**:
   - Automatically redirected to: `http://localhost:3000/dashboard`

### For Different Roles:

- **Kitchen Staff**: Login → Dashboard → Orders
- **Front of House**: Login → Dashboard → POS
- **Marketing**: Login → Dashboard → Blog/Contents
- **Finance**: Login → Dashboard → Expenses/Sales
- **Stock Manager**: Login → Dashboard → Stock

---

## 🔒 Security Notes

- All admin routes require authentication
- Role-based access control is enforced
- Public routes (/, /about, /menu, /blogs, /contact) don't require login
- Middleware redirects unauthenticated users to `/login`

---

## 🆘 Troubleshooting

### Can't Access Admin Dashboard?

1. **Check if you're logged in**: Go to `/login` first
2. **Verify your role**: Make sure your user has `ADMIN` role
3. **Check browser console**: Look for any errors
4. **Verify database**: Make sure MongoDB is connected

### Forgot Admin Password?

1. Create a new admin user:
   ```bash
   npm run create-admin newadmin@example.com newpassword123
   ```

2. Or update directly in MongoDB (not recommended for production)

---

## 📚 Additional Resources

- **Environment Variables**: See `ENV_VARIABLES.md`
- **Project Structure**: See `PROJECT_STRENGTHS.md`
- **API Documentation**: Check `/app/api/` directory

---

**Need Help?** Check the codebase or create an issue in the repository.

