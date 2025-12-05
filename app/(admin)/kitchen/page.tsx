"use client"

import { useState, useEffect } from "react"
import { toast } from "react-hot-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Clock,
  ChefHat,
  CheckCircle,
  RefreshCw,
  Utensils,
  Users,
  Timer,
} from "lucide-react"
import { format } from "date-fns"
import { useLocale } from "@/lib/locale-context"

type OrderStatus = "PENDING" | "AWAITING_APPROVAL" | "CONFIRMED" | "PREPARING" | "PICKUP" | "READY" | "SERVED" | "COMPLETED" | "CANCELLED"

type OrderItem = {
  itemId: string
  quantity: number
  unitPrice: number
  subtotal: number
  specialInstructions?: string
  status: "PENDING" | "PREPARING" | "READY" | "SERVED"
}

type Order = {
  _id: string
  orderNumber: string
  tableNumber: string
  numberOfGuests: number
  items: OrderItem[]
  status: OrderStatus
  createdAt: string
  updatedAt: string
}

type MenuItem = {
  _id: string
  name: string
  preparationTime: number
}

const statusColors: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-500",
  AWAITING_APPROVAL: "bg-orange-500",
  CONFIRMED: "bg-blue-500",
  PREPARING: "bg-purple-500",
  PICKUP: "bg-green-500",
  READY: "bg-green-500",
  SERVED: "bg-gray-500",
  COMPLETED: "bg-gray-500",
  CANCELLED: "bg-red-500",
}

export default function KitchenDisplayPage() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const statusLabels: Record<OrderStatus, string> = {
    PENDING: L("Pending", "በመጠባበቅ ላይ"),
    AWAITING_APPROVAL: L("Awaiting Approval", "ማረጋገጥ በመጠባበቅ ላይ"),
    CONFIRMED: L("Confirmed", "ተረጋገጠ"),
    PREPARING: L("Preparing", "በማዘጋጀት ላይ"),
    PICKUP: L("Pickup", "ለመውሰድ ዝግጁ"),
    READY: L("Ready", "ዝግጁ ነው"),
    SERVED: L("Served", "ተዘርፏል"),
    COMPLETED: L("Completed", "ተጠናቋል"),
    CANCELLED: L("Cancelled", "ተሰርዟል"),
  }

  const [orders, setOrders] = useState<Order[]>([])
  const [menuItems, setMenuItems] = useState<Record<string, MenuItem>>({})
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true) // Enable polling for order updates

  const fetchOrders = async () => {
    try {
      // Fetch orders with statuses that should be displayed in kitchen
      const response = await fetch("/api/order?status=CONFIRMED&status=PREPARING&status=PICKUP&status=READY")
      const data = await response.json()
      if (data.success) {
        // Use 'data' field if available (for kitchen display), otherwise use 'orders'
        const ordersData = data.data || data.orders || []
        setOrders(ordersData)
      } else {
        console.error("Failed to fetch orders: API returned success=false", data)
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error)
      toast.error(L("Failed to fetch orders", "ትእዛዞችን ማመጣት አልተሳካም።"))
    } finally {
      setLoading(false)
    }
  }

  const fetchMenuItems = async () => {
    try {
      const response = await fetch("/api/items")
      const data = await response.json()
      if (data.success) {
        const itemsMap: Record<string, MenuItem> = {}
        const items = data.items || data.data || []
        items.forEach((item: MenuItem) => {
          itemsMap[item._id] = item
        })
        setMenuItems(itemsMap)
      }
    } catch (error) {
      console.error("Failed to fetch menu items:", error)
      toast.error(L("Failed to fetch menu items", "የምናሌ እቃዎችን ማመጣት አልተሳካም።"))
    }
  }

  useEffect(() => {
    fetchOrders()
    fetchMenuItems()
  }, [])


  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchOrders()
      }, 5000) // Refresh every 5 seconds
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const response = await fetch(`/api/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      const data = await response.json()
      if (data.success) {
        toast.success(L("Order status updated", "የትእዛዝ ሁኔታ ተዘምኗል።"))
        fetchOrders()
      } else {
        toast.error(data.message || L("Failed to update order", "ትእዛዙን ማዘመን አልተሳካም።"))
      }
    } catch (error) {
      toast.error(L("An error occurred", "ስህተት ተፈጥሯል።"))
    }
  }

  const getElapsedTime = (createdAt: string) => {
    const now = new Date()
    const created = new Date(createdAt)
    const diff = Math.floor((now.getTime() - created.getTime()) / 1000 / 60) // minutes
    return diff
  }

  const getEstimatedTime = (items: OrderItem[]) => {
    let maxTime = 0
    items.forEach((item) => {
      const menuItem = menuItems[item.itemId]
      if (menuItem && menuItem.preparationTime > maxTime) {
        maxTime = menuItem.preparationTime
      }
    })
    return maxTime
  }

  const activeOrders = orders.filter(
    (order) => order.status !== "SERVED" && order.status !== "COMPLETED"
  )

  const sortedOrders = [...activeOrders].sort((a, b) => {
    const statusPriority: Record<OrderStatus, number> = {
      PENDING: 1,
      AWAITING_APPROVAL: 1,
      CONFIRMED: 2,
      PREPARING: 3,
      PICKUP: 4,
      READY: 4,
      SERVED: 5,
      COMPLETED: 6,
      CANCELLED: 7,
    }
    return (statusPriority[a.status] || 99) - (statusPriority[b.status] || 99)
  })

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/10 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white flex items-center gap-2">
              <ChefHat className="h-8 w-8" />
              {L("Kitchen Display System", "የኩሽን ማሳያ ስርዓት")}
            </h1>
            <p className="text-white/80 mt-1">
              {L("Real-time order queue for kitchen staff", "ለኩሽን ሰራተኞች በቅርብ ጊዜ የትእዛዝ ቅደም ተከተል")}
            </p>
          </div>
          <div className="flex gap-2 items-center">
            <Button
              variant="outline"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={autoRefresh ? "bg-green-500/20" : ""}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${autoRefresh ? "animate-spin" : ""}`} />
              {L("Auto Refresh", "ራስ-ሰር እንደገና መጫን")}: {autoRefresh ? L("ON", "በርቷል") : L("OFF", "ጠፍቷል")}
            </Button>
            <Button variant="outline" onClick={fetchOrders}>
              <RefreshCw className="mr-2 h-4 w-4" />
              {L("Refresh Now", "አሁን እንደገና ይጫኑ")}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-white text-center py-12">
            {L("Loading orders...", "ትእዛዞችን በመጫን ላይ...")}
          </div>
        ) : sortedOrders.length === 0 ? (
          <Card className="bg-card text-white">
            <CardContent className="py-12 text-center">
              <ChefHat className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl font-bold">
                {L("No active orders", "ምንም በስራ ላይ ያለ ትእዛዝ የለም።")}
              </p>
              <p className="text-white/80 mt-2">
                {L("All orders have been completed", "ሁሉም ትእዛዞች ተጠናቅቀዋል።")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedOrders.map((order) => {
              const elapsed = getElapsedTime(order.createdAt)
              const estimated = getEstimatedTime(order.items)
              const remaining = Math.max(0, estimated - elapsed)

              return (
                <Card
                  key={order._id}
                  className={`bg-card text-white border-2 ${
                    order.status === "READY"
                      ? "border-green-500"
                      : order.status === "PREPARING"
                      ? "border-purple-500"
                      : "border-yellow-500"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl font-bold">
                          {L("Order", "ትእዛዝ")} #{order.orderNumber}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${statusColors[order.status]} text-white`}>
                            {statusLabels[order.status]}
                          </Badge>
                          <span className="text-sm text-white/80">
                            {L("Table", "ጠረጴዛ")} {order.tableNumber}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-sm text-white/80">
                          <Users className="h-4 w-4" />
                          {order.numberOfGuests} {L("guests", "እንግዶች")}
                        </div>
                        <div className="flex items-center gap-1 text-sm text-white/80 mt-1">
                          <Timer className="h-4 w-4" />
                          {elapsed}
                          {L("m ago", " ደቂቃ በፊት")}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ScrollArea className="h-48">
                      <div className="space-y-2">
                        {order.items.map((item, idx) => {
                          const menuItem = menuItems[item.itemId]
                          return (
                            <div key={idx} className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="font-bold text-white">
                                  {menuItem?.name || `Item ${item.itemId.slice(-6)}`} x{item.quantity}
                                </div>
                                {item.specialInstructions && (
                                  <div className="text-xs text-yellow-400 mt-1">
                                    {L("Note", "ማስታወሻ")}: {item.specialInstructions}
                                  </div>
                                )}
                              </div>
                              <Badge
                                className={`${
                                  item.status === "READY"
                                    ? "bg-green-500"
                                    : item.status === "PREPARING"
                                    ? "bg-purple-500"
                                    : "bg-yellow-500"
                                } text-white`}
                              >
                                {item.status}
                              </Badge>
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                    <Separator className="bg-purple-500/50" />
                    <div className="flex justify-between items-center">
                        <div className="text-sm">
                        <div className="text-white/80">
                          {L("Est. Time", "ግምታዊ ጊዜ")}: {estimated} {L("min", "ደቂቃ")}
                        </div>
                        {remaining > 0 && (
                          <div className="text-yellow-400 font-bold">
                            {L("Remaining", "የሚቀር")}: {remaining} {L("min", "ደቂቃ")}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {order.status === "CONFIRMED" && (
                          <Button
                            size="sm"
                            onClick={() => updateOrderStatus(order._id, "PREPARING")}
                            className="bg-purple-500 hover:bg-purple-600"
                          >
                            {L("Start", "ጀምር")}
                          </Button>
                        )}
                        {order.status === "PREPARING" && (
                          <Button
                            size="sm"
                            onClick={() => updateOrderStatus(order._id, "READY")}
                            className="bg-green-500 hover:bg-green-600"
                          >
                            <CheckCircle className="mr-1 h-4 w-4" />
                            {L("Ready", "ዝግጁ ነው")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

