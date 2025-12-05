"use client"

import type React from "react"
import { useState, useMemo, useEffect } from "react"
import axios from "axios"
// Import charts normally - they're already optimized by Next.js
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, AreaChart, Area, Tooltip as RechartsTooltip } from "recharts"
import { motion, AnimatePresence } from "framer-motion"
import { useTheme } from "next-themes"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowDownIcon, ArrowUpIcon, DollarSign, ShoppingCart, Package, TrendingUp, Calendar, Users, Clock, ArrowUp, ArrowDown } from "lucide-react"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { DateRangePicker } from "./date-range-picker"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/lib/locale-context"

// API client setup
const api = axios.create({
  baseURL: "/api",
})

// API functions
const fetchExpenses = () => 
  api.get("/expense")
    .then((res) => {
      // Ensure we always return an array
      const data = res.data?.data
      return Array.isArray(data) ? data : []
    })
    .catch((error) => {
      console.error("Error fetching expenses:", error)
      return []
    })
const fetchWaitresses = () => api.get("/waitress").then((res) => res.data)
const fetchOrderReport = () => api.get("/order/report").then((res) => res.data)
const fetchStock = () => api.get("/stock").then((res) => res.data.data)
const fetchFeedback = () => api.get("/feedback").then((res) => res.data.feedback)
const fetchBlogPosts = () => api.get("/blog").then((res) => res.data.data)
const fetchMenuItems = () => api.get("/items").then((res) => res.data.items)
const fetchStockPurchases = () => api.get("/stock-purchase").then((res) => res.data.purchases)

// Types
interface Expense {
  _id: string
  title: string
  category: string
  amount: number
  date: string
}

interface Waitress {
  _id: string
  name: string
  phone: string
  shift: string
}

interface OrderReport {
  dailySales: Record<string, number>
  orderCount: number
}

interface StockItem {
  _id: string
  name: string
  currentStock: number
  minimumStock: number
}

interface FeedbackItem {
  _id: string
  rating: number
  comment: string
}

interface MenuItem {
  _id: string
  name: string
  price: number
  categoryId: string
}

interface StockPurchase {
  _id: string
  purchaseDate: string
  quantity: number
  unitPrice: number
}

// Utility functions
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("et-ET", { style: "currency", currency: "ETB" }).format(amount)
}

const calculatePercentageChange = (current: number, previous: number) => {
  if (previous === 0) return 100
  return ((current - previous) / previous) * 100
}

// Components
const StatCard = ({
  title,
  value,
  icon,
  change,
  isLoading,
  trend,
  description,
  color = "primary",
}: {
  title: string
  value: string
  icon: React.ReactNode
  change?: number
  isLoading: boolean
  trend?: "up" | "down" | "neutral"
  description?: string
  color?: "primary" | "success" | "warning" | "danger" | "info"
}) => {
  const colorStyles = {
    primary: "from-primary/10 to-primary/5 border-primary/20 dark:from-primary/20 dark:to-primary/5 dark:border-primary/30",
    success: "from-green-100/50 to-green-50/30 border-green-200 dark:from-green-900/20 dark:to-green-900/10 dark:border-green-800/30",
    warning: "from-amber-100/50 to-amber-50/30 border-amber-200 dark:from-amber-900/20 dark:to-amber-900/10 dark:border-amber-800/30",
    danger: "from-red-100/50 to-red-50/30 border-red-200 dark:from-red-900/20 dark:to-red-900/10 dark:border-red-800/30",
    info: "from-blue-100/50 to-blue-50/30 border-blue-200 dark:from-blue-900/20 dark:to-blue-900/10 dark:border-blue-800/30"
  }

  const iconStyles = {
    primary: "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground",
    success: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    danger: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    info: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
  }

  const trendStyles = {
    up: "text-green-600 dark:text-green-400",
    down: "text-red-600 dark:text-red-400",
    neutral: "text-gray-500 dark:text-gray-400"
  }

  return (
    <motion.div 
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={`bg-gradient-to-br from-[#932b9e] via-[#7a2a8a] to-[#662b9e] border-2 border-[#662b9e] hover:border-[#932b9e] hover:shadow-2xl transition-all duration-300 h-full overflow-hidden group relative`}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
          <div className="absolute top-0 right-0 h-32 w-32 bg-gradient-to-bl from-white/10 to-transparent rounded-full -mr-16 -mt-16 opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <div className={`p-2 rounded-full ${iconStyles[color]}`}>
      {icon}
          </div>
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <Skeleton className="h-8 w-[100px]" />
      ) : (
        <>
              <div className="text-2xl font-bold tracking-tight transition-all duration-200 group-hover:scale-105 origin-left">{value}</div>
              {description && (
                <p className="text-xs text-muted-foreground mt-1">{description}</p>
              )}
              {typeof change !== 'undefined' && (
                <div className="flex items-center mt-2 text-sm">
                  <span className={trendStyles[trend || 'neutral']}>
                    {trend === 'up' ? <ArrowUp className="h-3 w-3 mr-1 inline" /> : trend === 'down' ? <ArrowDown className="h-3 w-3 mr-1 inline" /> : null}
                    {change > 0 ? "+" : ""}{change.toFixed(1)}%
                  </span>
                  <span className="text-xs text-muted-foreground ml-2">from last period</span>
                </div>
              )}
        </>
      )}
    </CardContent>
  </Card>
    </motion.div>
)
}

const LoadingSpinner = () => (
  <div className="flex justify-center items-center h-40">
    <div className="relative h-20 w-20">
      <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
      <div className="absolute inset-2 rounded-full border-r-2 border-primary/60 animate-spin animate-reverse"></div>
      <div className="absolute inset-4 rounded-full border-b-2 border-primary/40 animate-spin animate-delay-150"></div>
    </div>
  </div>
)

// Non-Admin Dashboard Component
function NonAdminDashboard() {
  const { data: session } = useSession()
  const { locale } = useLocale()
  const userRole = session?.user?.role || "CUSTOMER"

  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const roleTitles: Record<string, { en: string; am: string }> = {
    KITCHEN: { en: "Kitchen Dashboard", am: "የኩይክን ዳሽቦርድ" },
    FB: { en: "Front of House Dashboard", am: "የፊት ክፍል ዳሽቦርድ" },
    MARKETING: { en: "Marketing Dashboard", am: "የግብይት ዳሽቦርድ" },
    FINANCE: { en: "Finance Dashboard", am: "የፋይናንስ ዳሽቦርድ" },
    STOCK_MANAGER: { en: "Stock Management Dashboard", am: "የስቶክ አስተዳደር ዳሽቦርድ" },
    CUSTOMER: { en: "Customer Dashboard", am: "የደንበኛ ዳሽቦርድ" },
  }

  return (
    <div className="container mx-auto p-4 min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-gray-900">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
          <motion.h1
            className="text-4xl font-bold text-center bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent dark:from-primary dark:to-blue-400"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {roleTitles[userRole]
            ? L(roleTitles[userRole].en, roleTitles[userRole].am)
            : L("Dashboard", "ዳሽቦርድ")}
        </motion.h1>

        <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
          <CardHeader>
            <CardTitle className="text-white">
              {L("Dashboard", "ዳሽቦርድ")}
            </CardTitle>
            <CardDescription className="text-white/80">
              {L(
                "Use the sidebar to navigate to your role-specific features.",
                "ለእርስዎ የተለመዱ ባህሪዎችን ለመድረስ የጎን ማስታወቂያውን ይጠቀሙ።"
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-muted-foreground">
                {L(
                  "This is your personalized dashboard. Access the features available for your role from the sidebar menu.",
                  "ይህ በእርስዎ ላይ የተሰራ የዳሽቦርድ ገፅ ነው። ለእርስዎ የሚገኙ ባህሪዎችን ከጎን ምናሌው ይመድሩ።"
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

// Main Dashboard Component
function Dashboard() {
  const { data: session, status } = useSession()
  const { locale } = useLocale()
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({ from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), to: new Date() })
  const { theme, setTheme } = useTheme()

  const L = (en: string, am: string) => (locale === "am" ? am : en)

  // Show loading state while checking session
  if (status === "loading") {
    return (
      <div className="container mx-auto p-4 min-h-screen bg-transparent flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  // If user is not admin, show non-admin dashboard
  if (session?.user?.role !== "ADMIN") {
    return <NonAdminDashboard />
  }

  // State for all data
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [waitresses, setWaitresses] = useState<Waitress[]>([])
  const [orderReport, setOrderReport] = useState<OrderReport | null>(null)
  const [stock, setStock] = useState<StockItem[]>([])
  const [feedback, setFeedback] = useState<FeedbackItem[]>([])
  const [blogPosts, setBlogPosts] = useState<any[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [stockPurchases, setStockPurchases] = useState<StockPurchase[]>([])
  
  // Loading states
  const [isLoadingExpenses, setIsLoadingExpenses] = useState(true)
  const [isLoadingWaitresses, setIsLoadingWaitresses] = useState(true)
  const [isLoadingOrderReport, setIsLoadingOrderReport] = useState(true)
  const [isLoadingStock, setIsLoadingStock] = useState(true)
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true)
  const [isLoadingBlogPosts, setIsLoadingBlogPosts] = useState(true)
  const [isLoadingMenuItems, setIsLoadingMenuItems] = useState(true)
  const [isLoadingStockPurchases, setIsLoadingStockPurchases] = useState(true)

  // Fetch all data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch all data in parallel
        const [expensesRes, waitressesRes, orderReportRes, stockRes, feedbackRes, blogPostsRes, menuItemsRes, stockPurchasesRes] = await Promise.allSettled([
          fetchExpenses(),
          fetchWaitresses(),
          fetchOrderReport(),
          fetchStock(),
          fetchFeedback(),
          fetchBlogPosts(),
          fetchMenuItems(),
          fetchStockPurchases(),
        ])

        if (expensesRes.status === "fulfilled") {
          const expensesData = expensesRes.value
          setExpenses(Array.isArray(expensesData) ? expensesData : [])
        } else {
          setExpenses([])
        }
        setIsLoadingExpenses(false)

        if (waitressesRes.status === "fulfilled") setWaitresses(waitressesRes.value)
        setIsLoadingWaitresses(false)

        if (orderReportRes.status === "fulfilled") setOrderReport(orderReportRes.value)
        setIsLoadingOrderReport(false)

        if (stockRes.status === "fulfilled") setStock(stockRes.value)
        setIsLoadingStock(false)

        if (feedbackRes.status === "fulfilled") setFeedback(feedbackRes.value)
        setIsLoadingFeedback(false)

        if (blogPostsRes.status === "fulfilled") setBlogPosts(blogPostsRes.value)
        setIsLoadingBlogPosts(false)

        if (menuItemsRes.status === "fulfilled") setMenuItems(menuItemsRes.value)
        setIsLoadingMenuItems(false)

        if (stockPurchasesRes.status === "fulfilled") setStockPurchases(stockPurchasesRes.value)
        setIsLoadingStockPurchases(false)
      } catch (error) {
        console.error("Error loading dashboard data:", error)
        // Set all loading states to false on error
        setIsLoadingExpenses(false)
        setIsLoadingWaitresses(false)
        setIsLoadingOrderReport(false)
        setIsLoadingStock(false)
        setIsLoadingFeedback(false)
        setIsLoadingBlogPosts(false)
        setIsLoadingMenuItems(false)
        setIsLoadingStockPurchases(false)
      }
    }

    loadData()
  }, [])

  const isLoading =
    isLoadingExpenses ||
    isLoadingWaitresses ||
    isLoadingOrderReport ||
    isLoadingStock ||
    isLoadingFeedback ||
    isLoadingBlogPosts ||
    isLoadingMenuItems ||
    isLoadingStockPurchases

  const filteredSalesData = useMemo(() => {
    if (!orderReport) return []
    return Object.entries(orderReport.dailySales)
      .filter(([date]) => {
        const salesDate = new Date(date)
        return salesDate >= dateRange.from && salesDate <= dateRange.to
      })
      .map(([date, sales]) => ({
        date: new Date(date).toISOString().split("T")[0],
        sales,
      }))
  }, [orderReport, dateRange])

  const todaysRevenue = useMemo(() => {
    if (!orderReport) return 0
    const today = new Date().toISOString().split("T")[0]
    return orderReport.dailySales[today] || 0
  }, [orderReport])

  const todaysExpenses = useMemo(() => {
    if (!expenses || !Array.isArray(expenses)) return 0
    const today = new Date().toISOString().split("T")[0]
    return expenses.filter((expense) => expense.date === today).reduce((sum: number, expense) => sum + expense.amount, 0)
  }, [expenses])

  const todaysStockCosts = useMemo(() => {
    if (!stockPurchases) return 0
    const today = new Date().toISOString().split("T")[0]
    return stockPurchases
      .filter((purchase) => purchase.purchaseDate.startsWith(today))
      .reduce((sum: number, purchase) => sum + purchase.quantity * purchase.unitPrice, 0)
  }, [stockPurchases])

  const stockData = useMemo(() => {
    if (!stock) return []
    return stock.map((item) => ({
      name: item.name,
      current: item.currentStock,
      minimum: item.minimumStock,
    }))
  }, [stock])

  const feedbackData = useMemo(() => {
    if (!feedback) return {}
    return feedback.reduce((acc: Record<string, number>, item) => {
      acc[item.rating] = (acc[item.rating] || 0) + 1
      return acc
    }, {})
  }, [feedback])

  const feedbackChartData = Object.entries(feedbackData).map(([rating, count]) => ({
    rating: Number(rating),
    count: Number(count),
  }))

  const totalRevenue = useMemo(() => {
    if (!orderReport) return 0
    return Object.values(orderReport.dailySales).reduce((sum: number, sales: number) => sum + sales, 0)
  }, [orderReport])

  const totalExpenses = useMemo(() => {
    if (!expenses || !Array.isArray(expenses)) return 0
    return expenses.reduce((sum: number, expense) => sum + expense.amount, 0)
  }, [expenses])

  const totalStockCosts = useMemo(() => {
    if (!stockPurchases) return 0
    return stockPurchases.reduce((sum: number, purchase) => sum + purchase.quantity * purchase.unitPrice, 0)
  }, [stockPurchases])

  const averageOrderValue = useMemo(() => {
    if (!orderReport || orderReport.orderCount === 0) return 0
    return totalRevenue / orderReport.orderCount
  }, [totalRevenue, orderReport])

  const criticalStock = useMemo(() => {
    if (!stock) return []
    return stock.filter(item => item.currentStock <= item.minimumStock)
  }, [stock])

  const getStockStatus = (item: StockItem) => {
    const ratio = item.currentStock / item.minimumStock
    if (ratio <= 0.5) return 'critical'
    if (ratio <= 1) return 'low'
    return 'good'
  }

  return (
    <div className="container mx-auto p-4 min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-gray-900">
      <AnimatePresence>
        {isLoading ? (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center mt-16"
          >
            <LoadingSpinner />
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              {L("Loading dashboard data...", "የዳሽቦርዱን መረጃ በመጫን ላይ...")}
            </p>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            <motion.h1 
              className="text-4xl font-bold text-center bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent dark:from-primary dark:to-blue-400"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {L("Restaurant Dashboard", "የሬስቶራንት ዳሽቦርድ")}
            </motion.h1>
            
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="grid grid-cols-4 max-w-xl mx-auto">
                <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  {L("Overview", "አጠቃላይ")}
                </TabsTrigger>
                <TabsTrigger value="sales" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <DollarSign className="w-4 h-4 mr-2" />
                  {L("Sales", "ሽያጭ")}
                </TabsTrigger>
                <TabsTrigger value="inventory" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <Package className="w-4 h-4 mr-2" /> 
                  {L("Inventory", "እቃ ማከማቻ")}
                </TabsTrigger>
                <TabsTrigger value="staff" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <Users className="w-4 h-4 mr-2" />
                  {L("Staff", "ሰራተኞች")}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview" className="space-y-6">
                {/* Today's Stats */}
                <motion.div 
                  className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                >
                  <StatCard
                    title={L("Today's Revenue", "የዛሬ ገቢ")}
                    value={formatCurrency(todaysRevenue)}
                    icon={<DollarSign className="h-4 w-4" />}
                    change={5.2}
                    trend="up"
                    isLoading={isLoading}
                    color="success"
                    description={L("Total sales for today", "ዛሬ የተፈጠሩ ጠቅላላ ሽያጮች")}
                  />
                  <StatCard
                    title={L("Today's Expenses", "የዛሬ ወጪዎች")}
                    value={formatCurrency(todaysExpenses)}
                    icon={<ArrowDownIcon className="h-4 w-4" />}
                    change={-2.1}
                    trend="down"
                    isLoading={isLoading}
                    color="danger"
                    description={L("Daily operational costs", "የቀኑ የስራ ወጪዎች")}
                  />
                  <StatCard
                    title={L("Today's Stock Costs", "የዛሬ የእቃ ወጪዎች")}
                    value={formatCurrency(todaysStockCosts)}
                    icon={<Package className="h-4 w-4" />}
                    change={1.8}
                    trend="up"
                    isLoading={isLoading}
                    color="warning"
                    description={L("Inventory purchases", "የእቃ ግዢዎች")}
                  />
                  <StatCard
                    title={L("Total Orders", "ጠቅላላ ትእዛዞች")}
                    value={orderReport ? orderReport.orderCount.toString() : "0"}
                    icon={<ShoppingCart className="h-4 w-4" />}
                    change={3.5}
                    trend="up"
                    isLoading={isLoading}
                    color="info"
                    description={L("Number of orders processed", "ተከናውነው ያሉ ትእዛዞች ብዛት")}
                  />
                </motion.div>

                {/* Overall Totals */}
                <motion.div 
                  className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                >
                  <StatCard
                    title={L("Total Revenue", "ጠቅላላ ገቢ")}
                    value={formatCurrency(totalRevenue)}
                    icon={<DollarSign className="h-4 w-4" />}
                    isLoading={isLoading}
                    color="primary"
                    description={L("All-time revenue", "እስካሁን ጠቅላላ ገቢ")}
                  />
                  <StatCard
                    title={L("Total Expenses", "ጠቅላላ ወጪዎች")}
                    value={formatCurrency(totalExpenses)}
                    icon={<ArrowDownIcon className="h-4 w-4" />}
                    isLoading={isLoading}
                    color="warning"
                    description={L("All-time expenses", "እስካሁን ጠቅላላ ወጪዎች")}
                  />
                  <StatCard
                    title={L("Total Stock Costs", "ጠቅላላ የእቃ ወጪዎች")}
                    value={formatCurrency(totalStockCosts)}
                    icon={<Package className="h-4 w-4" />}
                    isLoading={isLoading}
                    color="info"
                    description={L("Inventory investment", "በእቃ ላይ የተደረገ ኢንቨስትመንት")}
                  />
                  <StatCard
                    title={L("Average Order Value", "አማካኝ የትእዛዝ ዋጋ")}
                    value={formatCurrency(averageOrderValue)}
                    icon={<ShoppingCart className="h-4 w-4" />}
                    isLoading={isLoading}
                    color="success"
                    description={L("Revenue per order", "በእያንዳንዱ ትእዛዝ ገቢ")}
                  />
                </motion.div>

                {/* Sales Chart */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                >
                  <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <div>
                        <CardTitle className="text-xl text-white">
                          {L("Sales Overview", "የሽያጭ አጠቃላይ እይታ")}
                        </CardTitle>
                        <CardDescription className="text-white/80">
                          {L("Daily revenue over time", "በቀን የሚለው የገቢ መጠን")}
                        </CardDescription>
                      </div>
                    <DateRangePicker
                      from={dateRange.from}
                      to={dateRange.to}
                        onSelect={(range) => {
                          if ('from' in range && 'to' in range) {
                            setDateRange(range as { from: Date; to: Date })
                          }
                        }}
                    />
                  </CardHeader>
                  <CardContent>
                    <ChartContainer
                      config={{
                        sales: {
                          label: "Sales",
                          color: "hsl(var(--chart-1))",
                        },
                      }}
                      className="h-[400px]"
                    >
                        {filteredSalesData.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full">
                            <Calendar className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-4" />
                            <p className="text-gray-500 dark:text-gray-400">
                              {L(
                                "No sales data available for the selected period",
                                "ለተመረጠው ጊዜ ምንም የሽያጭ መረጃ የለም።"
                              )}
                            </p>
                            <Button variant="outline" className="mt-4" onClick={() => setDateRange({ from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), to: new Date() })}>
                              {L("Reset to Last 30 Days", "ወደ መጨረሻው 30 ቀን መመለስ")}
                            </Button>
                          </div>
                        ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={filteredSalesData}>
                          <defs>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-sales)" stopOpacity={0.8} />
                              <stop offset="95%" stopColor="var(--color-sales)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis 
                                dataKey="date" 
                                tickMargin={10}
                                tickFormatter={(value) => {
                                  const date = new Date(value);
                                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                }}
                              />
                              <YAxis 
                                tickFormatter={(value) => {
                                  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
                                  return value;
                                }}
                              />
                              <RechartsTooltip
                                content={({ active, payload }) => {
                                  if (active && payload && payload.length) {
                                    return (
                                      <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 shadow-lg rounded-lg">
                                        <p className="text-gray-500 text-xs">{new Date(payload[0].payload.date).toLocaleDateString('en-US', { 
                                          weekday: 'long', 
                                          year: 'numeric', 
                                          month: 'long', 
                                          day: 'numeric' 
                                        })}</p>
                                        <p className="text-lg font-bold text-primary">
                                          {formatCurrency(payload[0].value as number)}
                                        </p>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                          <Area
                            type="monotone"
                            dataKey="sales"
                            stroke="var(--color-sales)"
                                strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorSales)"
                                activeDot={{ r: 6, strokeWidth: 2, stroke: "white" }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                        )}
                    </ChartContainer>
                  </CardContent>
                </Card>
                </motion.div>

                {/* Critical Stock */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                >
                  <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                    <CardHeader>
                        <CardTitle className="flex items-center text-white">
                          <Package className="h-5 w-5 mr-2 text-amber-500" />
                          {L("Critical Stock Items", "አስቸኳይ ወደሚያሉ የእቃ እቃዎች")}
                        </CardTitle>
                        <CardDescription className="text-white/80">
                          {L("Items that need restocking soon", "በቅርቡ እንደገና መሙላት ያለባቸው እቃዎች")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {criticalStock.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                          <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full mb-4">
                            <Package className="h-8 w-8 text-green-600 dark:text-green-400" />
                          </div>
                          <p className="text-gray-700 dark:text-gray-300 font-medium">
                            {L("All inventory items are at healthy levels", "ሁሉም የእቃ እቃዎች በጤናማ ደረጃ ላይ ናቸው")}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-1">
                            {L(
                              "There are no items below their minimum stock threshold",
                              "ከዝቅተኛው ደረጃ በታች ያሉ እቃዎች የሉም።"
                            )}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {criticalStock.slice(0, 4).map((item) => {
                            const status = getStockStatus(item);
                            const statusColors = {
                              critical: {
                                bg: 'bg-red-600 dark:bg-red-500/80',
                                text: 'text-red-600 dark:text-red-400',
                                badge: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                              },
                              low: {
                                bg: 'bg-amber-500 dark:bg-amber-500/80',
                                text: 'text-amber-600 dark:text-amber-400',
                                badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                              },
                              good: {
                                bg: 'bg-green-500 dark:bg-green-500/80',
                                text: 'text-green-600 dark:text-green-400',
                                badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                              }
                            };
                            
                            const percentage = Math.min(100, Math.round((item.currentStock / item.minimumStock) * 100));
                            
                            return (
                              <div key={item._id} className="p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="font-medium">{item.name}</div>
                                <Badge className={statusColors[status].badge}>
                                  {status === 'critical'
                                    ? L("Critical", "አስቸኳይ")
                                    : status === 'low'
                                    ? L("Low Stock", "ዝቅተኛ እቃ")
                                    : L("Good", "ጥሩ")}
                                </Badge>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="w-full">
                                    <Progress value={percentage} className="h-2" />
                                    <div className="flex justify-between mt-1 text-xs text-gray-500 dark:text-gray-400">
                                      <span>
                                        {L("Current:", "አሁን፦")}
                                        <span className={statusColors[status].text}> {item.currentStock}</span>
                                      </span>
                                      <span>
                                        {L("Minimum:", "ዝቅተኛ፦")} {item.minimumStock}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {criticalStock.length > 4 && (
                            <div className="text-center pt-2">
                              <Button variant="outline" size="sm">
                                {L("View all", "ሁሉንም ይመልከቱ")} {criticalStock.length} {L("items", "እቃዎች")}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>

              <TabsContent value="sales" className="space-y-6">
                {/* Recent Expenses */}
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="flex items-center text-white">
                      <ArrowDownIcon className="h-5 w-5 mr-2 text-red-500" />
                      {L("Recent Expenses", "ቅርብ ጊዜ ወጪዎች")}
                    </CardTitle>
                    <CardDescription className="text-white/80">
                      {L("Latest financial outflows", "በቅርቡ የተፈጠሩ የገንዘብ ወጪዎች")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {expenses && expenses.length > 0 ? (
                      <div className="rounded-md border dark:border-gray-800 overflow-hidden">
                    <Table>
                          <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
                        <TableRow>
                          <TableHead>{L("Title", "ርዕስ")}</TableHead>
                          <TableHead>{L("Category", "ምድብ")}</TableHead>
                          <TableHead>{L("Amount", "መጠን")}</TableHead>
                          <TableHead>{L("Date", "ቀን")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                            {expenses.slice(0, 5).map((expense) => (
                              <TableRow key={expense._id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                              <TableCell className="font-medium">{expense.title}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="bg-gray-50 dark:bg-gray-800">
                                    {expense.category}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-red-600 dark:text-red-400 font-medium">{formatCurrency(expense.amount)}</TableCell>
                                <TableCell className="text-gray-500 dark:text-gray-400">{new Date(expense.date).toLocaleDateString()}</TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-full mb-4">
                          <Clock className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 font-medium">
                          {L("No recent expenses", "ምንም የቅርብ ጊዜ ወጪ የለም")}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-1">
                          {L("There are no expense records available to display", "ለማሳየት የሚገኙ የወጪ መዝገቦች የሉም።")}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Menu Items */}
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="flex items-center text-white">
                      <ShoppingCart className="h-5 w-5 mr-2 text-primary" />
                      {L("Popular Menu Items", "ታዋቂ የምናሌ እቃዎች")}
                    </CardTitle>
                    <CardDescription className="text-white/80">
                      {L("Best selling products", "በጣም የሚሸጡ ምርቶች")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {menuItems && menuItems.length > 0 ? (
                      <div className="rounded-md border dark:border-gray-800 overflow-hidden">
                    <Table>
                          <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
                        <TableRow>
                          <TableHead>{L("Name", "ስም")}</TableHead>
                          <TableHead>{L("Price", "ዋጋ")}</TableHead>
                          <TableHead>{L("Category", "ምድብ")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                            {menuItems.slice(0, 5).map((item) => (
                              <TableRow key={item._id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                              <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell className="text-primary font-medium">{formatCurrency(item.price)}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="bg-gray-50 dark:bg-gray-800">
                                    {item.categoryId}
                                  </Badge>
                                </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-full mb-4">
                          <ShoppingCart className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 font-medium">
                          {L("No menu items", "ምንም የምናሌ እቃዎች የሉም")}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-1">
                          {L("There are no menu items available to display", "ለማሳየት የሚገኙ የምናሌ እቃዎች የሉም።")}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="inventory" className="space-y-6">
                {/* Inventory Status */}
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="flex items-center text-white">
                      <Package className="h-5 w-5 mr-2 text-blue-500" />
                      {L("Inventory Status", "የእቃ ሁኔታ")}
                    </CardTitle>
                    <CardDescription className="text-white/80">
                      {L("Current stock levels compared to minimum requirements", "የአሁኑ የእቃ መጠን ከዝቅተኛው መጠን ጋር ተወዳድሮ")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {stockData.length > 0 ? (
                    <ChartContainer
                      config={{
                        current: {
                          label: "Current Stock",
                          color: "hsl(var(--chart-1))",
                        },
                        minimum: {
                          label: "Minimum Stock",
                          color: "hsl(var(--chart-2))",
                        },
                      }}
                      className="h-[400px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stockData}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                          <XAxis dataKey="name" />
                          <YAxis />
                            <RechartsTooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  return (
                                    <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 shadow-lg rounded-lg">
                                      <p className="font-medium">{payload[0].payload.name}</p>
                                      <div className="mt-2 space-y-1">
                                        <p className="text-sm flex items-center">
                                          <span className="w-3 h-3 rounded-full bg-blue-500 mr-2"></span>
                                          Current: <span className="font-medium ml-1">{payload[0].value}</span>
                                        </p>
                                        <p className="text-sm flex items-center">
                                          <span className="w-3 h-3 rounded-full bg-amber-500 mr-2"></span>
                                          Minimum: <span className="font-medium ml-1">{payload[1].value}</span>
                                        </p>
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend wrapperStyle={{ paddingTop: 20 }} />
                            <Bar 
                              dataKey="current" 
                              fill="var(--color-current)" 
                              name="Current Stock" 
                              radius={[4, 4, 0, 0]}
                              animationDuration={1500}
                            />
                            <Bar 
                              dataKey="minimum" 
                              fill="var(--color-minimum)" 
                              name="Minimum Stock" 
                              radius={[4, 4, 0, 0]}
                              animationDuration={1500}
                            />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-full mb-4">
                          <Package className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 font-medium">
                          {L("No inventory data", "ምንም የእቃ መረጃ የለም")}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-1">
                          {L("There are no inventory items available to display", "ለማሳየት የሚገኙ የእቃ እቃዎች የሉም።")}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="staff" className="space-y-6">
                {/* Staff Schedule */}
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="flex items-center text-white">
                      <Users className="h-5 w-5 mr-2 text-violet-500" />
                      {L("Staff Schedule", "የሰራተኞች መርሀ ግብር")}
                    </CardTitle>
                    <CardDescription className="text-white/80">
                      {L("Current team member shifts", "የአሁኑ የቡድን አባላት ቀን ተስተካክሎች")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {waitresses && waitresses.length > 0 ? (
                      <div className="rounded-md border dark:border-gray-800 overflow-hidden">
                    <Table>
                          <TableHeader className="bg-gray-50 dark:bg-gray-900/50">
                        <TableRow>
                          <TableHead>{L("Name", "ስም")}</TableHead>
                          <TableHead>{L("Phone", "ስልክ")}</TableHead>
                          <TableHead>{L("Shift", "ስፖር")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                            {waitresses.map((waitress) => (
                              <TableRow key={waitress._id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                              <TableCell className="font-medium">{waitress.name}</TableCell>
                              <TableCell>{waitress.phone}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className={
                                    waitress.shift === "Morning" 
                                      ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/30" 
                                      : waitress.shift === "Evening"
                                      ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/30"
                                      : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800/30"
                                  }>
                                    {waitress.shift}
                                  </Badge>
                                </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-full mb-4">
                          <Users className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 font-medium">
                          {L("No staff data", "ምንም የሰራተኞች መረጃ የለም")}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-1">
                          {L("There are no staff members available to display", "ለማሳየት የሚገኙ ሰራተኞች የሉም።")}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Dashboard

