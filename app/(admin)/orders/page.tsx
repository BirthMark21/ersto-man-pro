"use client"

import { useState, useEffect, useCallback, useMemo, useTransition } from "react"
import { toast, Toaster } from "react-hot-toast"
import { format } from "date-fns"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  CalendarIcon,
  MoreHorizontal,
  Grid,
  List,
  Search,
  RefreshCcw,
  Eye,
  Trash2,
  Clock,
  DollarSign,
  Users,
  Utensils,
  MapPin,
  CheckCircle,
  XCircle,
  AlertCircle,
  Coffee,
  Truck,
  ThumbsUp,
  CreditCard,
  Receipt,
  ChefHat,
  Loader2,
  Phone,
  User,
  MessageCircle,
} from "lucide-react"
import { useLocale } from "@/lib/locale-context"

type OrderStatus = "PENDING" | "AWAITING_APPROVAL" | "CONFIRMED" | "PREPARING" | "PICKUP" | "SERVED" | "COMPLETED" | "CANCELLED"

type Order = {
  _id: string
  orderNumber: string
  tableNumber: string
  waiterId: string
  numberOfGuests: number
  items: Array<{
    itemId: string
    quantity: number
    unitPrice: number
    subtotal: number
    status: string
  }>
  status: OrderStatus
  totalAmount: number
  discount: number
  tax: number
  finalAmount: number
  paymentMethod: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

type Waitress = {
  _id: string
  name: string
  phone: string
  shift: string
  isActive: boolean
}

type MenuItem = {
  _id: string
  name: string
  description: string
  price: number
  imageUrl: string
  preparationTime: number
}

const statusOptions: OrderStatus[] = ["PENDING", "AWAITING_APPROVAL", "CONFIRMED", "PREPARING", "PICKUP", "SERVED", "COMPLETED", "CANCELLED"]

const statusIcons: Record<OrderStatus, React.ReactElement> = {
  PENDING: <Clock className="h-4 w-4" />,
  AWAITING_APPROVAL: <AlertCircle className="h-4 w-4" />,
  CONFIRMED: <ThumbsUp className="h-4 w-4" />,
  PREPARING: <ChefHat className="h-4 w-4" />,
  PICKUP: <Truck className="h-4 w-4" />,
  SERVED: <Coffee className="h-4 w-4" />,
  COMPLETED: <CheckCircle className="h-4 w-4" />,
  CANCELLED: <XCircle className="h-4 w-4" />,
}

const statusColors: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-500 text-white border-yellow-600",
  AWAITING_APPROVAL: "bg-orange-500 text-white border-orange-600",
  CONFIRMED: "bg-blue-500 text-white border-blue-600",
  PREPARING: "bg-purple-500 text-white border-purple-600",
  PICKUP: "bg-indigo-500 text-white border-indigo-600",
  SERVED: "bg-green-500 text-white border-green-600",
  COMPLETED: "bg-teal-500 text-white border-teal-600",
  CANCELLED: "bg-red-500 text-white border-red-600",
}

const DeleteOrderDialog = ({ orderId, onDelete }: { orderId: string; onDelete: () => Promise<void> }) => {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    await onDelete()
    setIsDeleting(false)
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-[#662b9e] border-2 border-[#932b9e]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white">Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription className="text-white/80">
            This action cannot be undone. This will permanently delete the order and remove all associated data from our
            servers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-[#932b9e] border-[#662b9e] text-white hover:bg-[#662b9e]">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete Order"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default function OrderManagement() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const statusLabels: Record<OrderStatus, { en: string; am: string }> = {
    PENDING: { en: "Pending", am: "በመጠባበቅ ላይ" },
    AWAITING_APPROVAL: { en: "Awaiting Approval", am: "ማረጋገጫ በመጠባበቅ ላይ" },
    CONFIRMED: { en: "Confirmed", am: "ተረጋገጠ" },
    PREPARING: { en: "Preparing", am: "በመዘጋጀት ላይ" },
    PICKUP: { en: "Pickup", am: "ለመቀበል" },
    SERVED: { en: "Served", am: "ተሰርቷል" },
    COMPLETED: { en: "Completed", am: "ተጠናቋል" },
    CANCELLED: { en: "Cancelled", am: "ተሰርዟል" },
  }

  const paymentMethodLabels: Record<string, { en: string; am: string }> = {
    CASH: { en: "Cash", am: "ጥሬ ገንዘብ" },
    CARD: { en: "Card", am: "ካርድ" },
    MOBILE_PAYMENT: { en: "Mobile Payment", am: "ሞባይል ክፍያ" },
  }

  const getStatusLabel = (status: OrderStatus) => {
    const entry = statusLabels[status]
    if (!entry) return status
    return locale === "am" ? entry.am : entry.en
  }

  const getPaymentMethodLabel = (method: string) => {
    const upper = method?.toUpperCase?.() || method
    const entry = paymentMethodLabels[upper]
    if (!entry) return method
    return locale === "am" ? entry.am : entry.en
  }

  const [orders, setOrders] = useState<Order[]>([])
  const [waitresses, setWaitresses] = useState<Waitress[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<OrderStatus | null>(null)
  const [waitressFilter, setWaitressFilter] = useState<string | null>(null)
  const [dateFilter, setDateFilter] = useState<Date | null>(null)
  const [sortField, setSortField] = useState<keyof Order>("createdAt")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid")
  const itemsPerPage = 12

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      // Use AbortController for request cancellation
      const controller = new AbortController()
      const response = await fetch("/api/order", {
        signal: controller.signal,
        // Add cache headers for better performance
        next: { revalidate: 30 }, // Revalidate every 30 seconds
      })
      if (!response.ok) throw new Error(L("Failed to fetch orders", "ትእዛዞችን ማመጣት አልተሳካም።"))
      const data = await response.json()
      setOrders(data.orders)
      setTotalPages(Math.ceil(data.orders.length / itemsPerPage))
    } catch (error: any) {
      if (error.name === 'AbortError') {
        // Request was cancelled, ignore
        return
      }
      console.error("Error fetching orders:", error)
      toast.error(L("Failed to fetch orders", "ትእዛዞችን ማመጣት አልተሳካም።"))
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchWaitresses = useCallback(async () => {
    try {
      const response = await fetch("/api/waitress", {
        next: { revalidate: 60 }, // Revalidate every minute
      })
      if (!response.ok) throw new Error(L("Failed to fetch waitresses", "አገልጋዮችን ማመጣት አልተሳካም።"))
      const data = await response.json()
      setWaitresses(data)
    } catch (error) {
      console.error("Error fetching waitresses:", error)
      toast.error(L("Failed to fetch waitresses", "አገልጋዮችን ማመጣት አልተሳካም።"))
    }
  }, [])

  // Optimize: Fetch in parallel and don't block navigation
  useEffect(() => {
    // Start fetching immediately, don't wait
    const ordersPromise = fetchOrders()
    const waitressesPromise = fetchWaitresses()
    
    // Cleanup on unmount
    return () => {
      // Cancel any pending requests if component unmounts
    }
  }, []) // Empty deps - only fetch once on mount

  const handleDeleteOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/order/${orderId}`, {
        method: "DELETE",
      })
      if (!response.ok) throw new Error(L("Failed to delete order", "ትእዛዙን መሰረዝ አልተሳካም።"))
      toast.success(L("Order deleted successfully", "ትእዛዙ በተሳካ ሁኔታ ተሰርዟል።"))
      fetchOrders()
    } catch (error) {
      console.error("Error deleting order:", error)
      toast.error(L("Failed to delete order", "ትእዛዙን መሰረዝ አልተሳካም።"))
    }
  }

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const response = await fetch(`/api/order/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        const message =
          data?.message ||
          data?.error ||
          L("Failed to update order status. Please try again.", "የትእዛዙን ሁኔታ ማዘመን አልተሳካም። እባክዎ ዳግም ይሞክሩ።")
        throw new Error(message)
      }

      toast.success(
        data.message ||
          L(
            `Order status updated to ${newStatus} successfully.`,
            `የትእዛዙ ሁኔታ ወደ ${newStatus} በተሳካ ሁኔታ ተቀይሯል።`
          )
      )
      fetchOrders()
    } catch (error: any) {
      console.error("Error updating order status:", error)
      toast.error(error?.message || L("Failed to update order status.", "የትእዛዙን ሁኔታ ማዘመን አልተሳካም።"))
    }
  }

  const handleApproveOrder = async (orderId: string) => {
    await handleStatusUpdate(orderId, "CONFIRMED")
  }

  const handleRejectOrder = async (orderId: string) => {
    await handleStatusUpdate(orderId, "CANCELLED")
  }

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.tableNumber.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = !statusFilter || order.status === statusFilter
    const matchesWaitress = !waitressFilter || order.waiterId === waitressFilter
    const matchesDate = !dateFilter || new Date(order.createdAt).toDateString() === dateFilter.toDateString()
    return matchesSearch && matchesStatus && matchesWaitress && matchesDate
  })

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (a[sortField] < b[sortField]) return sortDirection === "asc" ? -1 : 1
    if (a[sortField] > b[sortField]) return sortDirection === "asc" ? 1 : -1
    return 0
  })

  const paginatedOrders = sortedOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const handleSort = (field: keyof Order) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const OrderDetailModal = ({ order }: { order: Order }) => {
    const [waitress, setWaitress] = useState<Waitress | null>(null)
    const [menuItems, setMenuItems] = useState<Record<string, MenuItem>>({})

    useEffect(() => {
      const fetchWaitress = async () => {
        // Only fetch if waiterId exists and is not empty
        if (!order.waiterId || order.waiterId.trim() === "") {
          setWaitress(null)
          return
        }

        try {
          const response = await fetch(`/api/waitress/${order.waiterId}`)
          if (!response.ok) {
            // Handle different error statuses gracefully
            if (response.status === 404 || response.status === 400) {
              // Waitress not found or invalid ID - set to null
              setWaitress(null)
              return
            }
            // For other errors, log but don't throw
            const errorData = await response.json().catch(() => ({}))
            console.warn("Failed to fetch waitress:", response.status, errorData)
            setWaitress(null)
            return
          }
          const data = await response.json()
          setWaitress(data)
        } catch (error) {
          // Network errors or JSON parsing errors
          console.error("Error fetching waitress:", error)
          setWaitress(null) // Set to null on error to prevent UI issues
        }
      }

      const fetchMenuItems = async () => {
        const itemIds = order.items.map((item) => item.itemId)
        const itemsData: Record<string, MenuItem> = {}
        
        // Use Promise.allSettled to handle errors gracefully
        const fetchPromises = itemIds.map(async (id) => {
          try {
            const response = await fetch(`/api/items/${id}`)
            
            if (!response.ok) {
              // Check if it's a 404 (item not found) or other error
              if (response.status === 404) {
                console.warn(`Item ${id} not found - may have been deleted`)
                return { id, item: null, error: 'Item not found' }
              }
              
              // Try to get error message from response
              let errorMessage = `Failed to fetch item ${id}`
              try {
                const errorData = await response.json()
                errorMessage = errorData.message || errorData.error || errorMessage
              } catch {
                errorMessage = `HTTP ${response.status}: ${response.statusText}`
              }
              
              throw new Error(errorMessage)
            }
            
            const result = await response.json()
            
            // Check if response has the expected structure
            if (!result || !result.success) {
              console.warn(`Invalid response format for item ${id}:`, result)
              return { id, item: null, error: 'Invalid response format' }
            }
            
            // Handle both { data } and direct item structure
            const item = result.data || result.item || result
            if (!item || !item._id) {
              console.warn(`Item data missing for ${id}`)
              return { id, item: null, error: 'Item data missing' }
            }
            
            return { id, item, error: null }
          } catch (error) {
            console.error(`Error fetching item ${id}:`, error)
            return { 
              id, 
              item: null, 
              error: error instanceof Error ? error.message : 'Unknown error' 
            }
          }
        })
        
        const results = await Promise.allSettled(fetchPromises)
        
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            const { id, item } = result.value
            if (item) {
              itemsData[id] = item
            } else {
              // Create a fallback item for missing items
              itemsData[id] = {
                _id: id,
                name: `Item ${id.substring(0, 8)}... (Not Found)`,
                description: 'This item may have been deleted',
                price: 0,
                imageUrl: '/placeholder.svg',
                categoryId: '',
                requiredStock: [],
                nutritionalInfo: { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
                preparationTime: 0,
                isActive: false,
                isFeatured: false,
              } as MenuItem
            }
          } else {
            // Handle rejected promises
            const id = itemIds[index]
            console.error(`Promise rejected for item ${id}:`, result.reason)
            itemsData[id] = {
              _id: id,
              name: `Item ${id.substring(0, 8)}... (Error)`,
              description: 'Failed to load item details',
              price: 0,
              imageUrl: '/placeholder.svg',
              categoryId: '',
              requiredStock: [],
              nutritionalInfo: { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
              preparationTime: 0,
              isActive: false,
              isFeatured: false,
            } as MenuItem
          }
        })
        
        setMenuItems(itemsData)
      }

      fetchWaitress()
      fetchMenuItems()
    }, [order])

    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" className="text-white hover:bg-[#662b9e]">
            <Eye className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl bg-[#662b9e] border-2 border-[#932b9e]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center text-white">
              <Receipt className="mr-2 h-6 w-6" />
              {L("Order Details", "የትእዛዝ ዝርዝር")}
            </DialogTitle>
            <DialogDescription className="text-white/80">
              {L("Order", "ትእዛዝ")} #{order.orderNumber} - {new Date(order.createdAt).toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[70vh] pr-4">
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center text-white">
                      <MapPin className="mr-2 h-5 w-5" />
                      {L("Order Information", "የትእዛዝ መረጃ")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center text-white">
                      <MapPin className="mr-2 h-4 w-4" />
                      <span>
                        {L("Table:", "ጠረጴዛ፦")} {order.tableNumber}
                      </span>
                    </div>
                    <div className="flex items-center text-white">
                      <Users className="mr-2 h-4 w-4" />
                      <span>
                        {L("Guests:", "እንግዶች፦")} {order.numberOfGuests}
                      </span>
                    </div>
                    <div className="flex items-center text-white">
                      <AlertCircle className="mr-2 h-4 w-4" />
                      <span>{L("Status:", "ሁኔታ፦")}</span>
                      <Badge variant="outline" className={`ml-2 border-2 ${statusColors[order.status]}`}>
                        {statusIcons[order.status]} {getStatusLabel(order.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center text-white">
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>
                        {L("Payment Method:", "የክፍያ መንገድ፦")} {getPaymentMethodLabel(order.paymentMethod)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center text-white">
                      <User className="mr-2 h-5 w-5" />
                      {L("Waitress Information", "የአገልጋይ መረጃ")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {waitress ? (
                      <>
                        <div className="flex items-center space-x-4">
                          <Avatar>
                            <AvatarImage src="/placeholder-avatar.jpg" />
                            <AvatarFallback className="bg-[#662b9e] text-white">{waitress.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-white">{waitress.name}</p>
                            <p className="text-sm text-white/80">
                              {waitress.shift} {L("Shift", "ስፖር")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center text-white">
                          <Phone className="mr-2 h-4 w-4" />
                          <span>{waitress.phone}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center space-x-2 text-white">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{L("Loading waitress information...", "የአገልጋይ መረጃን በመጫን ላይ...")}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
              <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center text-white">
                      <Utensils className="mr-2 h-5 w-5" />
                      {L("Order Items", "የትእዛዝ እቃዎች")}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table className="bg-[#932b9e] text-white">
                    <TableHeader className="bg-[#662b9e]">
                      <TableRow className="border-[#662b9e] hover:bg-[#932b9e]">
                        <TableHead className="text-white">{L("Item", "እቃ")}</TableHead>
                        <TableHead className="text-white">{L("Quantity", "ብዛት")}</TableHead>
                        <TableHead className="text-white">{L("Unit Price", "የእያንዳንዱ ዋጋ")}</TableHead>
                        <TableHead className="text-white">{L("Subtotal", "ንዑስ ድምር")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {order.items.map((item, index) => (
                        <TableRow key={index} className="border-[#662b9e] hover:bg-[#932b9e]">
                          <TableCell className="text-white bg-[#932b9e]">
                            {menuItems[item.itemId] ? (
                              <div className="flex items-center space-x-3">
                                <img
                                  src={menuItems[item.itemId].imageUrl || "/placeholder.svg"}
                                  alt={menuItems[item.itemId].name}
                                  className="w-12 h-12 rounded-md object-cover"
                                />
                                <div>
                                  <p className="font-medium">{menuItems[item.itemId].name}</p>
                                  {menuItems[item.itemId].name?.includes('(Not Found)') || menuItems[item.itemId].name?.includes('(Error)') ? (
                                    <p className="text-xs text-yellow-300 mt-1">
                                      {L("Item may have been deleted", "እቃው ምናልባት ተሰርዞ ይሆናል።")}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>{L("Loading item details...", "የእቃውን ዝርዝር መረጃ በመጫን ላይ...")}</span>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-white bg-[#932b9e]">{item.quantity}</TableCell>
                          <TableCell className="text-white bg-[#932b9e]">
                            {item.unitPrice.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}
                          </TableCell>
                          <TableCell className="text-white bg-[#932b9e]">
                            {item.subtotal.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
              <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold flex items-center text-white">
                    <DollarSign className="mr-2 h-5 w-5" />
                    {L("Order Summary", "የትእዛዝ ማጠቃለያ")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-center text-white">
                    <span>{L("Subtotal:", "ንዑስ ድምር፦")}</span>
                    <span>{order.totalAmount.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}</span>
                  </div>
                  <div className="flex justify-between items-center text-white">
                    <span>{L("Discount:", "ቅናሽ፦")}</span>
                    <span>{order.discount.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}</span>
                  </div>
                  <div className="flex justify-between items-center text-white">
                    <span>{L("Tax:", "ግብር፦")}</span>
                    <span>{order.tax.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}</span>
                  </div>
                  <Separator className="bg-[#662b9e]" />
                  <div className="flex justify-between items-center font-bold text-white">
                    <span>{L("Total:", "ጠቅላላ፦")}</span>
                    <span>{order.finalAmount.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Details Section - Only show for orders awaiting approval */}
              {order.status === "AWAITING_APPROVAL" && (
                <Card className="bg-[#662b9e] border-2 border-[#932b9e]">
                    <CardHeader>
                  <CardTitle className="text-lg font-semibold flex items-center text-white">
                      <CreditCard className="mr-2 h-5 w-5" />
                      {L("Payment Details", "የክፍያ ዝርዝሮች")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="bg-[#932b9e] p-4 rounded-lg border-2 border-[#662b9e]">
                      <div className="space-y-3">
                        <div className="flex items-center gap-4 p-3 bg-[#662b9e] rounded-lg">
                          <div className="p-2 bg-[#932b9e] rounded-lg">
                            <User className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-white/80 mb-1">
                              {L("Account", "መለያ")}
                            </p>
                            <p className="font-bold text-lg text-white">1000123456789</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 p-3 bg-[#662b9e] rounded-lg">
                          <div className="p-2 bg-[#932b9e] rounded-lg">
                            <MessageCircle className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-white/80 mb-1">Telegram</p>
                            <p className="font-bold text-lg text-white">@manyazewal</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 p-3 bg-[#662b9e] rounded-lg">
                          <div className="p-2 bg-[#932b9e] rounded-lg">
                            <Phone className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-white/80 mb-1">
                              {L("Phone", "ስልክ")}
                            </p>
                            <p className="font-bold text-lg text-white">+251 91 062 6529</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-yellow-500 p-4 rounded-lg border-2 border-yellow-600">
                      <p className="text-sm text-white leading-relaxed">
                        <strong className="font-bold">{L("Important:", "አስፈላጊ፦")}</strong>{" "}
                        {L(
                          "Customer should share payment screenshot via Telegram to",
                          "ደንበኛው የክፍያ ስክሪንሹን በቴሌግራም ወደ"
                        )}{" "}
                        <strong>@manyazewal</strong>{" "}
                        {L("for order approval.", "ለትእዛዙ ማረጋገጫ።")}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    )
  }

  const OrderCard = ({ order }: { order: Order }) => {
    const waitress = waitresses.find((w) => w._id === order.waiterId)

    return (
      <Card className="bg-[#932b9e] border-2 border-[#662b9e] hover:shadow-lg transition-shadow duration-300">
        <CardHeader>
          <CardTitle className="flex justify-between items-center text-white">
            <span className="text-lg font-bold">
              {L("Order", "ትእዛዝ")} #{order.orderNumber}
            </span>
            <Badge variant="outline" className={`border-2 ${statusColors[order.status]}`}>
              {statusIcons[order.status]} {order.status}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex items-center space-x-4">
            <Avatar>
              <AvatarImage src="/placeholder-avatar.jpg" />
              <AvatarFallback className="bg-[#662b9e] text-white">{waitress?.name.charAt(0) || "W"}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-white">
                {waitress?.name || L("Unknown Waitress", "ያልታወቀ አገልጋይ")}
              </p>
              <p className="text-sm text-white/80">
                {(waitress?.shift || L("Unknown", "ያልታወቀ"))} {L("Shift", "ስፖር")}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center text-white">
              <Clock className="mr-2 h-4 w-4" />
              <span>{new Date(order.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex items-center text-white">
              <MapPin className="mr-2 h-4 w-4" />
              <span>
                {L("Table", "ጠረጴዛ")} {order.tableNumber}
              </span>
            </div>
            <div className="flex items-center text-white">
              <Users className="mr-2 h-4 w-4" />
              <span>
                {order.numberOfGuests} {L("guests", "እንግዶች")}
              </span>
            </div>
            <div className="flex items-center text-white">
              <DollarSign className="mr-2 h-4 w-4" />
              <span>{order.finalAmount.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}</span>
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-between bg-[#932b9e]">
          <OrderDetailModal order={order} />
          {order.status === "AWAITING_APPROVAL" ? (
            <div className="flex gap-2">
              <Button
                onClick={() => handleApproveOrder(order._id)}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {L("Approve", "አጽድቅ")}
              </Button>
              <Button
                onClick={() => handleRejectOrder(order._id)}
                variant="destructive"
                className="text-white"
              >
                <XCircle className="h-4 w-4 mr-2" />
                {L("Reject", "አለመቀበል")}
              </Button>
            </div>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e]">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-[#932b9e] border-[#662b9e]">
                <DropdownMenuLabel className="text-white">{L("Actions", "ተግባራት")}</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#662b9e]" />
                <DeleteOrderDialog orderId={order._id} onDelete={() => handleDeleteOrder(order._id)} />
                <DropdownMenuSeparator className="bg-[#662b9e]" />
                <DropdownMenuLabel className="text-white">{L("Change Status", "ሁኔታ መቀየር")}</DropdownMenuLabel>
                {statusOptions.map((status) => (
                  <DropdownMenuItem key={status} onClick={() => handleStatusUpdate(order._id, status)} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                    {statusIcons[status]}
                    <span className="ml-2">{getStatusLabel(status)}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </CardFooter>
      </Card>
    )
  }

  const awaitingApprovalCount = orders.filter((o) => o.status === "AWAITING_APPROVAL").length

  return (
    <div className="container mx-auto p-4 space-y-6 bg-[#662b9e] min-h-screen">
      <Toaster />
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">
          {L("Order Management", "የትእዛዝ አስተዳደር")}
        </h1>
        <Button onClick={fetchOrders} variant="outline" size="icon" className="bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e]">
          <RefreshCcw className="h-4 w-4" />
        </Button>
      </div>

      {awaitingApprovalCount > 0 && (
        <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-yellow-400" />
                <div>
                  <p className="font-semibold text-white">
                    {awaitingApprovalCount}{" "}
                    {awaitingApprovalCount > 1
                      ? L("Orders Awaiting Approval", "ትእዛዞች ማረጋገጫ በመጠባበቅ ላይ")
                      : L("Order Awaiting Approval", "ትእዛዝ ማረጋገጫ በመጠባበቅ ላይ")}
                  </p>
                  <p className="text-sm text-white/80">
                    {L("Review and approve or reject pending orders", "በመጠባበቅ ላይ ያሉ ትእዛዞችን ይመርምሩ እና ያጽዱ ወይም ይተዉአቸው")}
                  </p>
                </div>
              </div>
              <Button
                onClick={() => setStatusFilter("AWAITING_APPROVAL")}
                variant="outline"
                className="border-[#662b9e] text-white hover:bg-[#662b9e]"
              >
                {L("View Pending Orders", "በመጠባበቅ ላይ ያሉ ትእዛዞችን ይመልከቱ")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
        <CardContent className="p-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder={L("Search orders...", "ትእዛዞችን ይፈልጉ...")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
              />
            </div>
            <Select onValueChange={(value) => setStatusFilter(value === "All" ? null : (value as OrderStatus))}>
              <SelectTrigger className="w-[180px] bg-[#662b9e] border-[#932b9e] text-white">
                <SelectValue placeholder={L("Filter by status", "በሁኔታ መለያየት")} />
              </SelectTrigger>
              <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                <SelectItem value="All" className="text-white">
                  {L("All Statuses", "ሁሉም ሁኔታዎች")}
                </SelectItem>
                {statusOptions.map((status) => (
                  <SelectItem key={status} value={status} className="text-white">
                    <div className="flex items-center">
                      {statusIcons[status]}
                      <span className="ml-2">{status}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select onValueChange={(value) => setWaitressFilter(value || null)}>
              <SelectTrigger className="w-[180px] bg-[#662b9e] border-[#932b9e] text-white">
                <SelectValue placeholder={L("Filter by waitress", "በአገልጋይ መለያየት")} />
              </SelectTrigger>
              <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                <SelectItem value="All" className="text-white">
                  {L("All Waitresses", "ሁሉም አገልጋዮች")}
                </SelectItem>
                {waitresses.map((waitress) => (
                  <SelectItem key={waitress._id} value={waitress._id} className="text-white">
                    {waitress.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[240px] justify-start text-left font-normal bg-[#662b9e] border-[#932b9e] text-white">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateFilter ? format(dateFilter, "PPP") : <span>{L("Filter by date", "በቀን መለያየት")}</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-[#932b9e] border-2 border-[#662b9e] text-white" align="start">
                <Calendar
                  mode="single"
                  selected={dateFilter || undefined}
                  onSelect={(date: Date | undefined) => setDateFilter(date || null)}
                  initialFocus
                  className="text-white"
                />
              </PopoverContent>
            </Popover>
            <Button
              onClick={() => {
                setSearchTerm("")
                setStatusFilter(null)
                setWaitressFilter(null)
                setDateFilter(null)
              }}
              variant="secondary"
              className="bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e]"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              {L("Clear Filters", "ማጣሪያዎችን ያጥፉ")}
            </Button>
            <div className="ml-auto">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setViewMode("list")}
                className={`bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e] ${viewMode === "list" ? "bg-[#932b9e] border-[#662b9e]" : ""}`}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setViewMode("grid")}
                className={`bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e] ${viewMode === "grid" ? "bg-[#932b9e] border-[#662b9e]" : ""}`}
              >
                <Grid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="w-full h-[200px] bg-[#932b9e] border-2 border-[#662b9e]">
              <CardHeader className="animate-pulse bg-[#662b9e] h-8 w-3/4 rounded" />
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full bg-[#662b9e]" />
                <Skeleton className="h-4 w-3/4 bg-[#662b9e]" />
                <Skeleton className="h-4 w-1/2 bg-[#662b9e]" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : viewMode === "list" ? (
        <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
          <Table className="bg-[#932b9e] text-white">
            <TableHeader className="bg-[#662b9e]">
              <TableRow className="border-[#662b9e] hover:bg-[#932b9e]">
                    <TableHead className="w-[100px] text-white">
                  <Button variant="ghost" onClick={() => handleSort("orderNumber")} className="text-white hover:bg-[#662b9e]">
                    {L("Order #", "ትእዛዝ #")}
                  </Button>
                </TableHead>
                <TableHead className="text-white">{L("Waitress", "አገልጋይ")}</TableHead>
                <TableHead className="text-white">
                  <Button variant="ghost" onClick={() => handleSort("tableNumber")} className="text-white hover:bg-[#662b9e]">
                    {L("Table", "ጠረጴዛ")}
                  </Button>
                </TableHead>
                <TableHead className="text-white">
                  <Button variant="ghost" onClick={() => handleSort("status")} className="text-white hover:bg-[#662b9e]">
                    {L("Status", "ሁኔታ")}
                  </Button>
                </TableHead>
                <TableHead className="text-white">
                  <Button variant="ghost" onClick={() => handleSort("finalAmount")} className="text-white hover:bg-[#662b9e]">
                    {L("Total", "ጠቅላላ")}
                  </Button>
                </TableHead>
                <TableHead className="text-white">
                  <Button variant="ghost" onClick={() => handleSort("createdAt")} className="text-white hover:bg-[#662b9e]">
                    {L("Date", "ቀን")}
                  </Button>
                </TableHead>
                <TableHead className="text-right text-white">{L("Actions", "ተግባራት")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedOrders.map((order) => {
                const waitress = waitresses.find((w) => w._id === order.waiterId)
                return (
                  <TableRow key={order._id} className="border-[#662b9e] hover:bg-[#932b9e]">
                    <TableCell className="font-medium text-white bg-[#932b9e]">{order.orderNumber}</TableCell>
                    <TableCell className="text-white bg-[#932b9e]">
                      <div className="flex items-center space-x-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src="/placeholder-avatar.jpg" />
                          <AvatarFallback className="bg-[#662b9e] text-white">{waitress?.name.charAt(0) || "W"}</AvatarFallback>
                        </Avatar>
                        <span>{waitress?.name || "Unknown"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-white bg-[#932b9e]">{order.tableNumber}</TableCell>
                    <TableCell className="text-white bg-[#932b9e]">
                      <Badge variant="outline" className={`border-2 ${statusColors[order.status]}`}>
                        {statusIcons[order.status]} {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-white bg-[#932b9e]">
                      {order.finalAmount.toLocaleString("en-ET", { style: "currency", currency: "ETB" })}
                    </TableCell>
                    <TableCell className="text-white bg-[#932b9e]">{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right text-white">
                      {order.status === "AWAITING_APPROVAL" ? (
                        <div className="flex gap-2 justify-end">
                          <Button
                            onClick={() => handleApproveOrder(order._id)}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            onClick={() => handleRejectOrder(order._id)}
                            size="sm"
                            variant="destructive"
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-white hover:bg-[#662b9e]">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-[#932b9e] border-[#662b9e]">
                              <DropdownMenuLabel className="text-white">Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator className="bg-[#662b9e]" />
                              <DeleteOrderDialog orderId={order._id} onDelete={() => handleDeleteOrder(order._id)} />
                              <DropdownMenuSeparator className="bg-[#662b9e]" />
                              <DropdownMenuLabel className="text-white">Change Status</DropdownMenuLabel>
                              {statusOptions.map((status) => (
                                <DropdownMenuItem key={status} onClick={() => handleStatusUpdate(order._id, status)} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                                  {statusIcons[status]}
                                  <span className="ml-2">{status}</span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <OrderDetailModal order={order} />
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedOrders.map((order) => (
            <OrderCard key={order._id} order={order} />
          ))}
        </div>
      )}

      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => currentPage > 1 && setCurrentPage((prev) => Math.max(1, prev - 1))}
              className={`bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e] ${currentPage === 1 ? "opacity-50 cursor-not-allowed" : ""}`}
            />
          </PaginationItem>
          {[...Array(totalPages)].map((_, i) => (
            <PaginationItem key={i}>
              <PaginationLink 
                onClick={() => setCurrentPage(i + 1)} 
                isActive={currentPage === i + 1}
                className={`bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e] ${currentPage === i + 1 ? "bg-[#932b9e] border-[#662b9e]" : ""}`}
              >
                {i + 1}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              onClick={() => currentPage < totalPages && setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className={`bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e] ${currentPage === totalPages ? "opacity-50 cursor-not-allowed" : ""}`}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

