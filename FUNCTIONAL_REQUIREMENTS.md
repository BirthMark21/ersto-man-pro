# EResto Restaurant Management System - Functional Requirements

This document lists all functional requirements that have been implemented in the EResto Restaurant Management System.

---

## 1. Authentication & Authorization

### 1.1 User Authentication
- ✅ **Email/Password Login** - Credentials-based authentication
- ✅ **Google OAuth Login** - Social authentication via Google
- ✅ **Session Management** - JWT-based sessions with MongoDB persistence
- ✅ **Remember Me** - Persistent login option
- ✅ **Password Hashing** - Bcrypt with 10 rounds
- ✅ **Login Attempt Limiting** - 5 attempts per 15 minutes (brute force protection)
- ✅ **Automatic Redirects** - Redirects authenticated users to dashboard
- ✅ **Logout Functionality** - Secure session termination

### 1.2 User Management
- ✅ **User Registration** - Admin can create users via API
- ✅ **User Creation Scripts** - `create-admin` and `create-user` scripts
- ✅ **Bulk User Creation** - `create-all-users` script for all roles
- ✅ **User Roles** - 8 distinct roles (ADMIN, KITCHEN, FB, MARKETING, CUSTOMER, FINANCE, STOCK_MANAGER, POS)
- ✅ **Role-Based Access Control (RBAC)** - Granular permissions per role
- ✅ **Route Protection** - Middleware-based route protection
- ✅ **Role-Based Navigation** - Customized sidebar navigation per role

### 1.3 Security Features
- ✅ **Rate Limiting** - Configurable rate limits per route type
  - Login: 5 requests per 15 minutes
  - API: 100 requests per minute
  - Upload: 10 requests per minute
  - Reports: 20 requests per hour
  - Strict: 10 requests per minute
- ✅ **Input Validation** - Zod schema validation for all inputs
- ✅ **Input Sanitization** - XSS prevention with DOMPurify
- ✅ **Error Message Sanitization** - Removes sensitive data in production
- ✅ **Request Size Validation** - 10MB maximum request size
- ✅ **CORS Configuration** - Configurable allowed origins
- ✅ **Security Headers** - X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, etc.
- ✅ **HTTPS Enforcement** - Strict-Transport-Security header (production)
- ✅ **Database Transactions** - Atomic operations for critical data
- ✅ **API Error Handling** - Centralized error handling with proper HTTP status codes

---

## 2. Core Restaurant Operations

### 2.1 Menu Management
- ✅ **Menu Items CRUD** - Create, Read, Update, Delete menu items
- ✅ **Item Categories** - Organize items by categories (FOOD, DRINK, OTHER)
- ✅ **Item Details** - Name, description, price, category, nutritional info
- ✅ **Nutritional Information** - Calories, protein, carbohydrates, fat
- ✅ **Preparation Time** - Track preparation time per item
- ✅ **Featured Items** - Mark items as featured
- ✅ **Active/Inactive Status** - Enable/disable items
- ✅ **Stock Requirements** - Link items to required stock items
- ✅ **Image Support** - Item images via AWS S3
- ✅ **Public Menu View** - Customers can view menu without login

### 2.2 Point of Sale (POS) System
- ✅ **POS Interface** - Dedicated POS page for order processing
- ✅ **Item Selection** - Searchable menu items
- ✅ **Quantity Management** - Adjust item quantities
- ✅ **Order Creation** - Create orders from POS
- ✅ **Real-time Processing** - Immediate order creation
- ✅ **Table Assignment** - Assign orders to tables
- ✅ **Order Status Tracking** - Multiple order states

### 2.3 Order Management

#### 2.3.1 In-Restaurant Orders
- ✅ **Order Creation** - Create table orders
- ✅ **Order Numbering** - Auto-generated unique order numbers
- ✅ **Table Management** - Assign orders to table numbers
- ✅ **Waiter Assignment** - Assign waitresses to orders
- ✅ **Guest Count** - Track number of guests per order
- ✅ **Order Items** - Multiple items per order with quantities
- ✅ **Order Statuses** - PENDING, CONFIRMED, PREPARING, READY, SERVED, COMPLETED, CANCELLED, AWAITING_APPROVAL
- ✅ **Tax Calculation** - Automatic 15% tax calculation
- ✅ **Discount Support** - Apply discounts to orders
- ✅ **Payment Methods** - CARD, CASH, MOBILE_PAYMENT
- ✅ **Order Approval** - Admin approval workflow for customer orders
- ✅ **Order History** - View past orders
- ✅ **Order Filtering** - Filter by status, date, table
- ✅ **Order Reports** - Sales reports by date range

#### 2.3.2 Delivery Orders
- ✅ **Delivery Order Creation** - Create delivery orders
- ✅ **Delivery Address** - Customer delivery address
- ✅ **Delivery Notes** - Special delivery instructions
- ✅ **Delivery Status Tracking** - Track delivery status
- ✅ **Delivery Reports** - Delivery order analytics

### 2.4 Customer Order Flow
- ✅ **Menu Browsing** - View menu items with images and details
- ✅ **Shopping Cart** - Add/remove items, update quantities
- ✅ **Cart Summary** - Subtotal, tax, and total calculation
- ✅ **Table Number Input** - Specify table number
- ✅ **Order Submission** - Submit orders for admin approval
- ✅ **Payment Information Display** - Show payment details (account name, bank account, Telegram, phone)
- ✅ **Order Confirmation** - Success message with instructions
- ✅ **Screenshot Instructions** - Guide users to share payment screenshot via Telegram

---

## 3. Inventory & Stock Management

### 3.1 Stock Management
- ✅ **Stock Items CRUD** - Create, Read, Update, Delete stock items
- ✅ **Stock Categories** - Organize stock by categories
- ✅ **Current Stock Tracking** - Real-time stock levels
- ✅ **Minimum Stock Levels** - Set minimum stock thresholds
- ✅ **Low Stock Alerts** - Notifications for low stock
- ✅ **Unit Management** - Track units (kg, liter, bottle, g, etc.)
- ✅ **Unit Price Tracking** - Current unit price per stock item
- ✅ **Stock Status** - Active/Inactive stock items

### 3.2 Stock Purchases
- ✅ **Purchase Recording** - Record stock purchases
- ✅ **Purchase History** - View all stock purchases
- ✅ **Supplier Information** - Track suppliers
- ✅ **Purchase Reports** - Stock purchase analytics
- ✅ **Purchase Date Tracking** - Track purchase dates
- ✅ **Quantity & Price** - Record quantity and unit price
- ✅ **Total Amount Calculation** - Automatic total calculation

### 3.3 Stock Categories
- ✅ **Category CRUD** - Create, Read, Update, Delete stock categories
- ✅ **Category Descriptions** - Descriptive category information

---

## 4. Financial Management

### 4.1 Expense Management
- ✅ **Expense CRUD** - Create, Read, Update, Delete expenses
- ✅ **Expense Categories** - Categorize expenses
- ✅ **Expense Amount** - Track expense amounts
- ✅ **Expense Date** - Record expense dates
- ✅ **Recurring Expenses** - Mark expenses as recurring
- ✅ **Expense Frequency** - Monthly, weekly, etc.
- ✅ **Expense Status** - Paid, Pending, etc.
- ✅ **Expense Priority** - High, Medium, Low, Critical
- ✅ **Expense Notes** - Additional expense information
- ✅ **Expense Tags** - Tag expenses for filtering
- ✅ **Expense Reports** - Financial analysis and tracking

### 4.2 Sales & Revenue
- ✅ **Sales Dashboard** - Real-time sales metrics
- ✅ **Sales Reports** - Daily, weekly, monthly sales analytics
- ✅ **Revenue Tracking** - Track total revenue
- ✅ **Order Analytics** - Order count and trends
- ✅ **Date Range Filtering** - Custom date range for reports
- ✅ **Sales Visualization** - Charts and graphs for sales data

---

## 5. Staff Management

### 5.1 Waitress Management
- ✅ **Waitress CRUD** - Create, Read, Update, Delete waitresses
- ✅ **Waitress Information** - Name, phone, shift
- ✅ **Shift Management** - Morning, Evening, Full Day shifts
- ✅ **Active Status** - Enable/disable waitresses
- ✅ **Waitress Assignment** - Assign waitresses to orders

### 5.2 Training Management
- ✅ **Training Materials CRUD** - Create, Read, Update, Delete training materials
- ✅ **Training Types** - Video, PDF, Text, Audio
- ✅ **File Upload** - Upload training files
- ✅ **Upload Status Tracking** - Track upload progress
- ✅ **Training Access** - All authenticated users can view training
- ✅ **Training Categories** - Organize training materials

---

## 6. Content Management

### 6.1 Blog Management
- ✅ **Blog Posts CRUD** - Create, Read, Update, Delete blog posts
- ✅ **Blog Categories** - NEWS, PROMOTION, EVENTS, COURSE
- ✅ **Rich Text Editor** - React Quill for content creation
- ✅ **Blog Tags** - Tag blog posts
- ✅ **Publish Date** - Schedule blog posts
- ✅ **Active Status** - Enable/disable blog posts
- ✅ **Public Blog View** - Customers can view blogs without login
- ✅ **Blog Detail Pages** - Individual blog post pages

### 6.2 Social Media Content
- ✅ **Content CRUD** - Create, Read, Update, Delete content
- ✅ **Platform Support** - Twitter, Facebook, Instagram, Telegram, Blog, TikTok
- ✅ **Content Types** - Text, Image, Video
- ✅ **Content Scheduling** - Schedule posts for future dates
- ✅ **Content Status** - Pending, Posted, Failed
- ✅ **Retry Mechanism** - Retry failed posts
- ✅ **Content Validation** - Validate content before posting

---

## 7. Customer Engagement

### 7.1 Customer Feedback
- ✅ **Feedback Collection** - Collect customer feedback
- ✅ **Feedback Visibility** - Public/Private feedback
- ✅ **Feedback Management** - View and manage all feedback
- ✅ **Contact Form** - Public contact form for inquiries
- ✅ **Feedback Storage** - Store feedback in database

### 7.2 Public Pages
- ✅ **Home Page** - Landing page with hero section
- ✅ **About Page** - Restaurant information
- ✅ **Menu Page** - Public menu viewing
- ✅ **Blogs Page** - Public blog listing
- ✅ **Contact Page** - Contact form and information
- ✅ **Google Maps Integration** - Location display on contact page

---

## 8. Dashboard & Analytics

### 8.1 Admin Dashboard
- ✅ **Real-time Metrics** - Sales, expenses, orders, stock levels
- ✅ **Interactive Charts** - Bar charts, area charts, line charts
- ✅ **Date Range Picker** - Custom date range filtering
- ✅ **Percentage Calculations** - Trend analysis with change indicators
- ✅ **Progress Indicators** - Visual progress bars
- ✅ **Key Performance Indicators (KPIs)** - Revenue, orders, expenses
- ✅ **Order Statistics** - Order count and trends
- ✅ **Stock Alerts** - Low stock notifications
- ✅ **Recent Activity** - Recent orders and updates

### 8.2 Role-Based Dashboards
- ✅ **Admin Dashboard** - Full access to all metrics
- ✅ **Non-Admin Dashboard** - Role-specific dashboard views
- ✅ **Customer Dashboard** - Limited view for customers

### 8.3 Reports
- ✅ **Order Reports** - Sales analytics by date range
- ✅ **Delivery Reports** - Delivery order analytics
- ✅ **Stock Purchase Reports** - Purchase history and analytics
- ✅ **Expense Reports** - Financial analysis
- ✅ **Sales Reports** - Revenue and sales trends

---

## 9. API Endpoints

### 9.1 Authentication APIs
- ✅ `POST /api/auth/[...nextauth]` - NextAuth authentication
- ✅ `POST /api/auth/register` - User registration
- ✅ `POST /api/auth/register/admin` - Admin user creation

### 9.2 Menu & Items APIs
- ✅ `GET /api/items` - Get all menu items
- ✅ `POST /api/items` - Create menu item
- ✅ `GET /api/items/[id]` - Get single item
- ✅ `PUT /api/items/[id]` - Update item
- ✅ `DELETE /api/items/[id]` - Delete item
- ✅ `GET /api/item-category` - Get item categories
- ✅ `POST /api/item-category` - Create item category
- ✅ `GET /api/item-category/[id]` - Get single category
- ✅ `PUT /api/item-category/[id]` - Update category
- ✅ `DELETE /api/item-category/[id]` - Delete category

### 9.3 Order APIs
- ✅ `GET /api/order` - Get all orders
- ✅ `POST /api/order` - Create order
- ✅ `GET /api/order/[id]` - Get single order
- ✅ `PUT /api/order/[id]` - Update order
- ✅ `DELETE /api/order/[id]` - Delete order
- ✅ `PATCH /api/order/[id]` - Update order status
- ✅ `GET /api/order/report` - Get order reports

### 9.4 Delivery APIs
- ✅ `GET /api/delivery` - Get all delivery orders
- ✅ `POST /api/delivery` - Create delivery order
- ✅ `GET /api/delivery/[id]` - Get single delivery order
- ✅ `PUT /api/delivery/[id]` - Update delivery order
- ✅ `DELETE /api/delivery/[id]` - Delete delivery order
- ✅ `PATCH /api/delivery/[id]` - Update delivery status
- ✅ `GET /api/delivery/report` - Get delivery reports

### 9.5 Stock APIs
- ✅ `GET /api/stock` - Get all stock items
- ✅ `POST /api/stock` - Create stock item
- ✅ `GET /api/stock/[id]` - Get single stock item
- ✅ `PUT /api/stock/[id]` - Update stock item
- ✅ `DELETE /api/stock/[id]` - Delete stock item
- ✅ `GET /api/stock-category` - Get stock categories
- ✅ `POST /api/stock-category` - Create stock category
- ✅ `GET /api/stock-category/[id]` - Get single stock category
- ✅ `PUT /api/stock-category/[id]` - Update stock category
- ✅ `DELETE /api/stock-category/[id]` - Delete stock category
- ✅ `GET /api/stock-purchase` - Get stock purchases
- ✅ `POST /api/stock-purchase` - Create stock purchase
- ✅ `GET /api/stock-purchase/[id]` - Get single stock purchase
- ✅ `PUT /api/stock-purchase/[id]` - Update stock purchase
- ✅ `DELETE /api/stock-purchase/[id]` - Delete stock purchase
- ✅ `GET /api/stock-purchase/report` - Get stock purchase reports

### 9.6 Expense APIs
- ✅ `GET /api/expense` - Get all expenses
- ✅ `POST /api/expense` - Create expense
- ✅ `GET /api/expense/[id]` - Get single expense
- ✅ `PUT /api/expense/[id]` - Update expense
- ✅ `DELETE /api/expense/[id]` - Delete expense

### 9.7 Blog APIs
- ✅ `GET /api/blog` - Get all blog posts (public)
- ✅ `POST /api/blog` - Create blog post
- ✅ `GET /api/blog/[id]` - Get single blog post (public)
- ✅ `PUT /api/blog/[id]` - Update blog post
- ✅ `DELETE /api/blog/[id]` - Delete blog post

### 9.8 Content APIs
- ✅ `GET /api/contents` - Get all content
- ✅ `POST /api/contents` - Create content
- ✅ `GET /api/contents/[id]` - Get single content
- ✅ `PUT /api/contents/[id]` - Update content
- ✅ `DELETE /api/contents/[id]` - Delete content

### 9.9 Feedback APIs
- ✅ `GET /api/feedback` - Get all feedback
- ✅ `POST /api/feedback` - Create feedback
- ✅ `GET /api/feedback/[id]` - Get single feedback
- ✅ `PUT /api/feedback/[id]` - Update feedback
- ✅ `DELETE /api/feedback/[id]` - Delete feedback

### 9.10 Training APIs
- ✅ `GET /api/training` - Get all training materials
- ✅ `POST /api/training` - Create training material
- ✅ `GET /api/training/[id]` - Get single training material
- ✅ `PUT /api/training/[id]` - Update training material
- ✅ `DELETE /api/training/[id]` - Delete training material
- ✅ `PATCH /api/training/[id]/status` - Update training upload status

### 9.11 Waitress APIs
- ✅ `GET /api/waitress` - Get all waitresses
- ✅ `POST /api/waitress` - Create waitress
- ✅ `GET /api/waitress/[id]` - Get single waitress
- ✅ `PUT /api/waitress/[id]` - Update waitress
- ✅ `DELETE /api/waitress/[id]` - Delete waitress

### 9.12 Health Check APIs
- ✅ `GET /api/health` - Public health check
- ✅ `GET /api/health/detailed` - Detailed health check (authenticated)

---

## 10. Database & Data Management

### 10.1 Database Operations
- ✅ **MongoDB Integration** - Native MongoDB driver
- ✅ **Connection Pooling** - Efficient database connections
- ✅ **Database Indexing** - Indexes on all collections
- ✅ **Database Migration** - Migration script for schema setup
- ✅ **Data Seeding** - Seed script with sample data (5 values per collection)
- ✅ **Transaction Support** - Database transactions for critical operations

### 10.2 Data Models
- ✅ **User Model** - User with roles and authentication
- ✅ **Item Model** - Menu items with categories
- ✅ **Item Category Model** - Item categorization
- ✅ **Order Model** - Table orders with status tracking
- ✅ **Delivery Order Model** - Delivery orders
- ✅ **Stock Model** - Inventory items
- ✅ **Stock Category Model** - Stock categorization
- ✅ **Stock Purchase Model** - Purchase tracking
- ✅ **Expense Model** - Financial expenses
- ✅ **Blog Model** - Blog posts
- ✅ **Content Model** - Social media content
- ✅ **Feedback Model** - Customer feedback
- ✅ **Training Model** - Training materials
- ✅ **Waitress Model** - Staff management

---

## 11. UI/UX Features

### 11.1 Design System
- ✅ **Purple Curtain Theme** - Custom purple gradient background with rope tension effect
- ✅ **Times New Roman Font** - Bold white text throughout
- ✅ **Responsive Design** - Mobile-first approach
- ✅ **Dark Mode Support** - Theme switching capability
- ✅ **Component Library** - shadcn/ui components
- ✅ **Tailwind CSS** - Utility-first styling

### 11.2 Animations & Interactions
- ✅ **Framer Motion** - Smooth page transitions
- ✅ **Component Animations** - Animated UI components
- ✅ **Loading States** - Skeleton loaders
- ✅ **Toast Notifications** - Success/error messages
- ✅ **Hover Effects** - Interactive card hover effects
- ✅ **Form Validation** - Real-time validation feedback

### 11.3 User Interface Components
- ✅ **Sidebar Navigation** - Role-based navigation menu
- ✅ **Dashboard Cards** - Stat cards with icons
- ✅ **Data Tables** - Sortable, filterable tables
- ✅ **Charts & Graphs** - Recharts integration
- ✅ **Date Pickers** - Custom date range picker
- ✅ **Dialogs & Modals** - Dialog components for actions
- ✅ **Sheets** - Side panel components
- ✅ **Forms** - React Hook Form with validation
- ✅ **Buttons** - Various button styles and states
- ✅ **Input Fields** - Text inputs, textareas, selects
- ✅ **Badges** - Status badges and labels
- ✅ **Alerts** - Alert components for notifications

---

## 12. Monitoring & Health

### 12.1 Health Monitoring
- ✅ **Health Check Endpoint** - Public health status
- ✅ **Detailed Health Check** - Database, memory, API usage (authenticated)
- ✅ **Database Health** - MongoDB connection status
- ✅ **Memory Usage Tracking** - System memory monitoring
- ✅ **API Usage Tracking** - Track API endpoint usage

### 12.2 Logging
- ✅ **Centralized Logging** - Structured logging utility
- ✅ **Error Logging** - Comprehensive error logging
- ✅ **Request Logging** - API request tracking
- ✅ **Sensitive Data Redaction** - Mask passwords and tokens in logs

---

## 13. Testing Infrastructure

### 13.1 Testing Setup
- ✅ **Jest Configuration** - Testing framework setup
- ✅ **Test Environment** - jsdom environment for React testing
- ✅ **Test Utilities** - Validation and rate limiter tests
- ✅ **Test Scripts** - npm test, test:watch, test:coverage

---

## 14. Development Tools

### 14.1 Scripts
- ✅ `npm run dev` - Development server with Turbopack
- ✅ `npm run build` - Production build
- ✅ `npm run start` - Production server
- ✅ `npm run migrate` - Database migration
- ✅ `npm run create-admin` - Create admin user
- ✅ `npm run create-user` - Create user with specific role
- ✅ `npm run create-all-users` - Create users for all roles
- ✅ `npm run seed` - Seed database with sample data
- ✅ `npm run test` - Run tests
- ✅ `npm run test:watch` - Watch mode testing
- ✅ `npm run test:coverage` - Test coverage report

### 14.2 Environment Configuration
- ✅ **Environment Variables** - Comprehensive .env.local setup
- ✅ **MongoDB Configuration** - Connection string management
- ✅ **AWS S3 Configuration** - File storage setup
- ✅ **NextAuth Configuration** - Authentication setup
- ✅ **Google OAuth Setup** - Social login configuration

---

## 15. File Storage

### 15.1 File Management
- ✅ **AWS S3 Integration** - Cloud file storage
- ✅ **Image Upload** - Upload images for items, blogs
- ✅ **File Upload** - Training materials, documents
- ✅ **File Validation** - File type and size validation

---

## 16. Customer Features

### 16.1 Customer Portal
- ✅ **Menu Viewing** - Browse menu items
- ✅ **Order Placement** - Add items to cart and place orders
- ✅ **Order History** - View past orders
- ✅ **Blog Viewing** - Read blog posts
- ✅ **Training Access** - View training materials (read-only)
- ✅ **Dashboard Access** - Limited dashboard view

---

## 17. Role-Specific Features

### 17.1 ADMIN Role
- ✅ Full access to all features
- ✅ User management
- ✅ System configuration
- ✅ All CRUD operations

### 17.2 KITCHEN Role
- ✅ View orders
- ✅ Update order status
- ✅ View training materials
- ✅ Dashboard access

### 17.3 FB (Front of House) Role
- ✅ POS system access
- ✅ Order management
- ✅ Waitress management
- ✅ Training access

### 17.4 MARKETING Role
- ✅ Blog management
- ✅ Content management
- ✅ Training access
- ✅ Dashboard access

### 17.5 FINANCE Role
- ✅ Expense management
- ✅ Sales reports
- ✅ Financial analytics
- ✅ Training access

### 17.6 STOCK_MANAGER Role
- ✅ Stock management
- ✅ Stock categories
- ✅ Stock purchase tracking
- ✅ Training access

### 17.7 POS Role
- ✅ POS system access
- ✅ Order processing
- ✅ Training access

### 17.8 CUSTOMER Role
- ✅ Menu viewing
- ✅ Order placement
- ✅ Blog viewing
- ✅ Training viewing (read-only)
- ✅ Limited dashboard

---

## 18. Business Logic

### 18.1 Order Processing
- ✅ **Automatic Order Numbering** - Unique order numbers
- ✅ **Tax Calculation** - 15% tax on orders
- ✅ **Discount Application** - Apply discounts to orders
- ✅ **Total Calculation** - Automatic subtotal, tax, total
- ✅ **Status Workflow** - Order status progression
- ✅ **Approval Workflow** - Admin approval for customer orders

### 18.2 Stock Management
- ✅ **Stock Deduction** - Automatic stock updates
- ✅ **Low Stock Detection** - Alert when below minimum
- ✅ **Stock Replenishment** - Purchase tracking

### 18.3 Financial Calculations
- ✅ **Revenue Calculation** - Total sales calculation
- ✅ **Expense Tracking** - Total expenses
- ✅ **Profit Analysis** - Revenue minus expenses
- ✅ **Percentage Changes** - Trend calculations

---

## Summary

**Total Functional Requirements Implemented: 200+**

The system includes:
- ✅ Complete authentication and authorization system
- ✅ Full CRUD operations for all entities
- ✅ Role-based access control with 8 user roles
- ✅ Comprehensive restaurant operations (POS, orders, menu, stock)
- ✅ Financial management (expenses, sales, reports)
- ✅ Content management (blogs, social media)
- ✅ Customer engagement (feedback, contact)
- ✅ Staff management (waitresses, training)
- ✅ Analytics and reporting
- ✅ Security features (rate limiting, validation, sanitization)
- ✅ Modern UI/UX with animations
- ✅ Database management and seeding
- ✅ API infrastructure with health monitoring
- ✅ Testing infrastructure

All features are production-ready with proper error handling, validation, and security measures.

