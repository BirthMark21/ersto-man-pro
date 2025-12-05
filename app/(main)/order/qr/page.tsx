"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Utensils,
  CheckCircle,
  Loader2,
  User,
  Phone,
  MessageCircle,
  Sparkles,
  QrCode,
  ClipboardList,
  Info,
  X,
  ChevronRight,
} from "lucide-react"
import Image from "next/image"
import { NavBar } from "@/components/NavBar"
import { useSession } from "next-auth/react"
import { useLocale } from "@/lib/locale-context"

// Disable static prerender for this page to avoid build-time CSR bailout issues
export const dynamic = "force-dynamic"

type MenuItem = {
  _id: string
  name: string
  description: string
  price: number
  imageUrl?: string
  categoryId: string
  isActive: boolean
}

type CartItem = {
  item: MenuItem
  quantity: number
}

// Inner component that uses useSearchParams, wrapped by a Suspense boundary
function QROrderPageContent() {
  const searchParams = useSearchParams()
  const tableNumber = searchParams.get("table") || ""
  const { data: session } = useSession()
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [tableInfo, setTableInfo] = useState<any>(null)
  const [showPaymentInfo, setShowPaymentInfo] = useState(false)
  const [orderNumber, setOrderNumber] = useState<string>("")
  const [orderMode, setOrderMode] = useState<"qr" | "manual" | null>(null)
  const [manualTableNumber, setManualTableNumber] = useState<string>("")
  const [showQRScanner, setShowQRScanner] = useState(false)
  const [scannerError, setScannerError] = useState<string>("")
  const [showQRCodePopup, setShowQRCodePopup] = useState(false)
  const [qrCodeImage, setQrCodeImage] = useState<string>("")
  const [showCartMobile, setShowCartMobile] = useState(false)
  const [addedItemId, setAddedItemId] = useState<string | null>(null)

  useEffect(() => {
    if (tableNumber) {
      setOrderMode("qr")
      // Set QR code image URL when table number is available
      const qrUrl = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=${tableNumber}`
      setQrCodeImage(qrUrl)
      fetchTableInfo()
      fetchMenuItems()
    } else {
      setLoading(false)
    }
  }, [tableNumber])

  useEffect(() => {
    if (orderMode === "manual" && manualTableNumber.trim()) {
      // Ensure QR code popup and scanner are closed when in manual order mode
      setShowQRCodePopup(false)
      setShowQRScanner(false)
      setQrCodeImage("")
      fetchMenuItems()
    }
  }, [orderMode, manualTableNumber])

  const fetchTableInfo = async () => {
    if (!tableNumber) {
      console.warn("No table number provided")
      return
    }
    
    try {
      // Try to fetch table info by tableNumber - handle both authenticated and unauthenticated cases
      const response = await fetch(`/api/table?tableNumber=${encodeURIComponent(tableNumber)}`)
      const data = await response.json()
      
      if (data.success && data.data && data.data.length > 0) {
        // Handle both string and number tableNumber comparisons
        const table = data.data.find((t: any) => {
          const tNum = String(t.tableNumber || "")
          const searchNum = String(tableNumber || "")
          return tNum === searchNum
        }) || data.data[0] // If not found, use first result
        
        if (table) {
          setTableInfo(table)
          console.log("Table found:", table)
        } else {
          console.warn(`Table ${tableNumber} not found in results`)
        }
      } else {
        // Table not found - this might be a valid table but not in the database
        // Still allow ordering since QR code validates the table
        console.warn(`Table ${tableNumber} not found in database, but proceeding with order`)
        // Set a minimal table info so the page can proceed
        setTableInfo({ tableNumber, isActive: true })
      }
    } catch (error) {
      // If API fails (e.g., requires auth), still allow ordering
      // The QR code itself validates the table
      console.warn("Could not fetch table info, but proceeding:", error)
      // Set a minimal table info so the page can proceed
      setTableInfo({ tableNumber, isActive: true })
    }
  }

  const fetchMenuItems = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/items")
      const data = await response.json()
      
      // The API returns { success: true, items: [...], pagination: {...} }
      if (data.success && data.items && Array.isArray(data.items)) {
        const activeItems = data.items.filter((item: MenuItem) => item.isActive)
        setMenuItems(activeItems)
        console.log(`Loaded ${activeItems.length} menu items`)
        if (activeItems.length === 0) {
          toast.error("No menu items available")
        }
      } else if (data.success && data.data && Array.isArray(data.data)) {
        // Fallback: handle case where API returns data.data
        const activeItems = data.data.filter((item: MenuItem) => item.isActive)
        setMenuItems(activeItems)
        console.log(`Loaded ${activeItems.length} menu items`)
      } else {
        console.error("Unexpected API response format:", data)
        toast.error("Failed to load menu - invalid response format")
        setMenuItems([])
      }
    } catch (error) {
      console.error("Error fetching menu items:", error)
      toast.error("Failed to load menu")
      setMenuItems([])
    } finally {
      setLoading(false)
    }
  }

  const addToCart = (item: MenuItem) => {
    if (!session) {
      toast.error(L("Please login or signup to add items to cart", "እቃዎችን ወደ ጋሪ ለማከል እባክዎን ይግቡ ወይም ይመዝገቡ።"))
      return
    }
    setCart((prev) => {
      const existing = prev.find((ci) => ci.item._id === item._id)
      if (existing) {
        return prev.map((ci) =>
          ci.item._id === item._id
            ? { ...ci, quantity: ci.quantity + 1 }
            : ci
        )
      }
      return [...prev, { item, quantity: 1 }]
    })
    // Visual feedback
    setAddedItemId(item._id)
    setTimeout(() => setAddedItemId(null), 1000)
    toast.success(L(`${item.name} added to cart! 🎉`, `${item.name} ወደ ጋሪ ታክሏል! 🎉`), {
      icon: '✅',
      duration: 2000,
    })
    // Show cart on mobile after adding item
    if (window.innerWidth < 1024) {
      setShowCartMobile(true)
    }
  }

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) => {
      const item = prev.find((ci) => ci.item._id === itemId)
      if (!item) return prev

      const newQuantity = item.quantity + delta
      if (newQuantity <= 0) {
        return prev.filter((ci) => ci.item._id !== itemId)
      }

      return prev.map((ci) =>
        ci.item._id === itemId ? { ...ci, quantity: newQuantity } : ci
      )
    })
  }

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((ci) => ci.item._id !== itemId))
    toast.success(L("Item removed from cart", "እቃው ከጋሪው ተወግዷል።"))
  }

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.item.price * item.quantity, 0)
  }

  const calculateTax = () => {
    return calculateSubtotal() * 0.15
  }

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax()
  }

  const handleSubmitOrder = async () => {
    if (!session) {
      toast.error(L("Please login or signup to place an order", "ትእዛዝ ለመስጠት እባክዎን ይግቡ ወይም ይመዝገቡ።"))
      return
    }

    if (cart.length === 0) {
      toast.error(L("Your cart is empty", "ጋሪዎ ባዶ ነው።"))
      return
    }

    const currentTable = getCurrentTableNumber()
    if (!currentTable) {
      toast.error(L("Table number is required", "የጠረጴዛ ቁጥር መሙላት ያስፈልጋል።"))
      return
    }

    setSubmitting(true)
    try {
      const orderItems = cart.map((cartItem) => ({
        itemId: cartItem.item._id,
        quantity: cartItem.quantity,
        unitPrice: cartItem.item.price,
        subtotal: cartItem.item.price * cartItem.quantity,
      }))

      const subtotal = calculateSubtotal()
      const tax = calculateTax()
      const total = calculateTotal()

      const response = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: currentTable,
          items: orderItems,
          totalAmount: subtotal,
          tax,
          finalAmount: total,
          discount: 0,
          paymentMethod: "MOBILE_PAYMENT",
          status: "AWAITING_APPROVAL",
          numberOfGuests: 1,
        }),
      })

      const data = await response.json()
      if (data.success || response.ok) {
        setOrderNumber(data.orderNumber || data.orderId || 'ORDER-' + Date.now())
        setShowPaymentInfo(true)
        setCart([])
        toast.success(L("Order placed successfully! Please check payment details.", "ትእዛዙ በተሳካ ሁኔታ ተቀብሏል! እባክዎን የክፍያ መረጃዎችን ያረጋግጡ።"))
      } else {
        toast.error(data.message || data.error || L("Failed to submit order", "ትእዛዙን መላክ አልተሳካም።"))
      }
    } catch (error) {
      toast.error(L("An error occurred while submitting your order", "ትእዛዙን በመላክ ላይ ስህተት ተፈጥሯል።"))
    } finally {
      setSubmitting(false)
    }
  }

  const handleManualOrderStart = async () => {
    if (!manualTableNumber.trim()) {
      toast.error(L("Please enter a table number", "እባክዎን የጠረጴዛ ቁጥር ያስገቡ።"))
      return
    }
    // Close any open QR code popups and scanners when starting manual order
    setShowQRCodePopup(false)
    setShowQRScanner(false)
    setQrCodeImage("")
    setOrderMode("manual")
    setLoading(true)
    // fetchMenuItems will be called by useEffect, but we can also call it directly
    await fetchMenuItems()
  }

  const getCurrentTableNumber = () => {
    return orderMode === "qr" ? tableNumber : manualTableNumber
  }

  const handleQRScan = () => {
    const input = document.getElementById("qrInput") as HTMLInputElement
    const scannedInput = input?.value?.trim()
    
    if (!scannedInput) {
      setScannerError(L("Please enter a QR code URL or table number", "እባክዎን የQR ኮድ URL ወይም የጠረጴዛ ቁጥር ያስገቡ።"))
      return
    }
    
    try {
      // Extract table number from URL or use directly
      const urlMatch = scannedInput.match(/table=([^&]+)/)
      const extractedTable = urlMatch ? urlMatch[1] : scannedInput.trim()
      
      if (extractedTable) {
        setScannerError("")
        // Navigate to the order page with table number
        window.location.href = `/order/qr?table=${encodeURIComponent(extractedTable)}`
      } else {
        setScannerError(L("Invalid table number. Please enter a valid URL or table number.", "የተሳሳተ የጠረጴዛ ቁጥር ነው። እባክዎን ትክክለኛ አድራሻ ወይም ቁጥር ያስገቡ።"))
      }
    } catch (error) {
      setScannerError(L("Error processing QR code. Please try again.", "QR ኮዱን በመስራት ላይ ስህተት ተፈጥሯል። እባክዎን ደግመው ይሞክሩ።"))
      console.error("QR scan error:", error)
    }
  }

  if (!tableNumber && !orderMode) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/10">
        <NavBar />
        <div className="container mx-auto p-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">
                {L("Place Your Order", "ትእዛዞን ያስገቡ")}
              </h1>
              <p className="text-white/80 text-sm sm:text-base">
                {L("Choose how you'd like to order", "ትእዛዝዎን ለመስጠት የሚመችዎትን መንገድ ይምረጡ")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* QR Code Order Option */}
              <Card className="bg-[#932b9e] border-2 border-[#662b9e] text-white hover:border-[#932b9e] transition-all">
                <CardContent className="p-4 sm:p-6 md:p-8 text-center">
                  <div 
                    className="cursor-pointer hover:opacity-80 transition-opacity mb-4 flex justify-center"
                    onClick={() => {
                      const qrUrl = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=YOUR_TABLE`
                      setQrCodeImage(qrUrl)
                      setShowQRCodePopup(true)
                    }}
                  >
                    {/* Display actual QR code image instead of icon */}
                    <div className="relative">
                      <div className="bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 p-2 sm:p-3 rounded-xl shadow-lg">
                        <div className="bg-white p-2 sm:p-3 rounded-lg">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=YOUR_TABLE`)}&color=000000&bgcolor=ffffff`}
                            alt="QR Code"
                            className="h-24 w-24 sm:h-32 sm:w-32 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <CardTitle className="text-xl sm:text-2xl mb-2 sm:mb-3 text-white">
                    {L("Scan QR Code", "QR ኮድ ይቃኙ")}
                  </CardTitle>
                  <p className="text-white/80 text-sm sm:text-base mb-4 sm:mb-6">
                    {L(
                      "Scan the QR code on your table to automatically detect your table number and start ordering",
                      "በጠረጴዛዎ ላይ ያለውን QR ኮድ በመቃኘት የጠረጴዛውን ቁጥር በራስ-ሰር ያስገቡ እና ትእዛዝ ይጀምሩ።",
                    )}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full">
                    <Button
                      onClick={() => {
                        // Generate QR code URL for generic table
                        const qrUrl = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=YOUR_TABLE`
                        setQrCodeImage(qrUrl)
                        setShowQRCodePopup(true)
                      }}
                      variant="outline"
                      className="flex-1 bg-transparent border-white/50 text-white hover:bg-white/10 h-11 sm:h-12 text-sm sm:text-base"
                    >
                      <QrCode className="h-4 w-4 mr-2" />
                      {L("View QR", "QR ይመልከቱ")}
                    </Button>
                    <Button
                      onClick={() => setShowQRScanner(true)}
                      className="flex-1 bg-primary hover:bg-primary/90 h-11 sm:h-12 text-sm sm:text-base"
                    >
                      <QrCode className="h-4 w-4 mr-2" />
                      {L("Scan QR", "QR ይቃኙ")}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Manual Order Option */}
              <Card className="bg-[#932b9e] border-2 border-[#662b9e] text-white hover:border-[#932b9e] transition-all">
                <CardContent className="p-4 sm:p-6 md:p-8">
                  <ClipboardList className="h-16 w-16 sm:h-20 sm:w-20 mx-auto mb-4 text-white" />
                  <CardTitle className="text-xl sm:text-2xl mb-3 text-center text-white">
                    {L("Walk-In Order", "በቀጥታ ትእዛዝ")}
                  </CardTitle>
                  <p className="text-white/80 text-sm sm:text-base mb-6 text-center">
                    {L(
                      "Enter your table number manually to browse the menu and place your order",
                      "ምናሌውን ለማየትና ትእዛዝ ለመስጠት የጠረጴዛውን ቁጥር በእጅ ያስገቡ።",
                    )}
                  </p>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="tableInput" className="text-white mb-2 block text-sm sm:text-base">
                        {L("Table Number", "የጠረጴዛ ቁጥር")}
                      </Label>
                      <Input
                        id="tableInput"
                        type="text"
                        placeholder={L("Enter table number", "የጠረጴዛ ቁጥር ያስገቡ")}
                        value={manualTableNumber}
                        onChange={(e) => setManualTableNumber(e.target.value)}
                        className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white h-11 sm:h-12 text-sm sm:text-base"
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            handleManualOrderStart()
                          }
                        }}
                      />
                    </div>
                    <Button
                      onClick={handleManualOrderStart}
                      className="w-full bg-primary hover:bg-primary/90 h-11 sm:h-12 text-sm sm:text-base"
                      disabled={!manualTableNumber.trim()}
                    >
                      <ClipboardList className="h-4 w-4 mr-2" />
                      {L("Start Ordering", "ትእዛዝ ይጀምሩ")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/10">
      <NavBar />
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-3">
            {orderMode === "qr" && <QrCode className="h-7 w-7 text-white animate-pulse" />}
            {orderMode === "manual" && <ClipboardList className="h-7 w-7 text-white" />}
            <h1 className="text-3xl sm:text-4xl font-bold text-white">
              {L("Order from Table", "ከጠረጴዛ")} {getCurrentTableNumber()}
            </h1>
          </div>
          <p className="text-white/90 text-base sm:text-lg mb-2">
            {orderMode === "qr"
              ? L("✨ Browse our delicious menu and place your order", "✨ ጣፋጭ ምናሌን ያስሱ እና ትእዛዝዎን ያስገቡ")
              : L(
                  "✨ Walk-in order - Browse our menu and place your order",
                  "✨ በቀጥታ ትእዛዝ - ምናሌውን ይመልከቱ እና ትእዛዝዎን ያስገቡ",
                )}
          </p>
          {cart.length > 0 && (
            <Badge className="bg-green-500/20 text-green-300 border-green-500/50 px-3 py-1 text-sm">
              {cart.length}{" "}
              {L(cart.length === 1 ? "item" : "items", cart.length === 1 ? "እቃ" : "እቃዎች")}{" "}
              {L("in cart", "በጋሪ ውስጥ")} • ETB {calculateTotal().toFixed(2)}
            </Badge>
          )}
          {orderMode === "manual" && (
                <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOrderMode(null)
                setManualTableNumber("")
              }}
              className="mt-3 text-white border-white/50 hover:bg-white/10"
            >
              Change Table
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Menu Items */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="text-white text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p>{L("Loading menu...", "ምናሌን በመጫን ላይ...")}</p>
              </div>
            ) : menuItems.length === 0 ? (
              <div className="text-white text-center py-12">
                <Utensils className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-xl font-bold mb-2">No Menu Items Available</p>
                <p className="text-white/80">Please check back later</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {menuItems.map((item) => {
                  const cartItem = cart.find((ci) => ci.item._id === item._id)
                  const isAdded = addedItemId === item._id
                  return (
                    <Card 
                      key={item._id} 
                      className={`bg-[#932b9e] border-2 border-[#662b9e] text-white hover:border-[#932b9e] transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] ${
                        isAdded ? 'ring-4 ring-green-500/50' : ''
                      }`}
                    >
                      {item.imageUrl && (
                        <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-t-lg">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            className="object-cover transition-transform duration-300 hover:scale-110"
                          />
                          {cartItem && (
                            <div className="absolute top-2 right-2">
                              <Badge className="bg-green-500 text-white border-0 shadow-lg">
                                {cartItem.quantity} in cart
                              </Badge>
                            </div>
                          )}
                        </div>
                      )}
                      <CardHeader className="pb-3">
                        <CardTitle className="text-white text-xl sm:text-2xl">{item.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-white/90 text-sm sm:text-base leading-relaxed">{item.description}</p>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div>
                            <span className="text-2xl sm:text-3xl font-bold text-white">
                              ETB {item.price.toFixed(2)}
                            </span>
                          </div>
                          {cartItem ? (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(item._id, -1)}
                                className="flex-1 sm:flex-none border-white/50 text-white hover:bg-white/10"
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <span className="font-bold text-white text-lg w-12 text-center">
                                {cartItem.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(item._id, 1)}
                                className="flex-1 sm:flex-none border-white/50 text-white hover:bg-white/10"
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="lg"
                              onClick={() => addToCart(item)}
                              className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-base px-6 py-2 shadow-lg hover:shadow-xl transition-all"
                            >
                              <Plus className="h-5 w-5 mr-2" />
                              Add to Cart
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>

          {/* Cart - Desktop */}
          <div className="hidden lg:block lg:col-span-1">
            <Card className="bg-[#932b9e] border-2 border-[#662b9e] text-white sticky top-4 shadow-2xl">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-6 w-6" />
                    <span>Your Order</span>
                    {cart.length > 0 && (
                      <Badge className="bg-primary text-white ml-2">
                        {cart.length}
                      </Badge>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-white/80">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Your cart is empty</p>
                  </div>
                ) : (
                  <>
                    <ScrollArea className="h-64 mb-4 pr-2">
                      <div className="space-y-3">
                        {cart.map((cartItem) => (
                          <div 
                            key={cartItem.item._id} 
                            className="flex items-start gap-3 p-3 bg-[#662b9e]/50 rounded-lg border border-[#932b9e]/50 hover:bg-[#662b9e] transition-colors"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-white text-sm sm:text-base truncate">{cartItem.item.name}</div>
                              <div className="text-xs sm:text-sm text-white/70 mt-1">
                                ETB {cartItem.item.price.toFixed(2)} × {cartItem.quantity} = ETB {(cartItem.item.price * cartItem.quantity).toFixed(2)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(cartItem.item._id, -1)}
                                className="h-8 w-8 p-0 border-white/50 text-white hover:bg-white/10"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="font-bold text-white w-8 text-center text-sm sm:text-base">
                                {cartItem.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(cartItem.item._id, 1)}
                                className="h-8 w-8 p-0 border-white/50 text-white hover:bg-white/10"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => removeFromCart(cartItem.item._id)}
                                className="h-8 w-8 p-0 border-red-500/50 text-red-300 hover:bg-red-500/20 ml-1"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                    <Separator className="bg-purple-500/50 mb-4" />
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-white">
                        <span>Subtotal:</span>
                        <span className="font-bold">ETB {calculateSubtotal().toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-white">
                        <span>Tax (15%):</span>
                        <span className="font-bold">ETB {calculateTax().toFixed(2)}</span>
                      </div>
                      <Separator className="bg-purple-500/50" />
                      <div className="flex justify-between text-xl font-bold text-white">
                        <span>Total:</span>
                        <span>ETB {calculateTotal().toFixed(2)}</span>
                      </div>
                    </div>
                    <Button
                      className="w-full bg-primary hover:bg-primary/90 h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all"
                      onClick={handleSubmitOrder}
                      disabled={submitting || cart.length === 0}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Submitting Order...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="mr-2 h-5 w-5" />
                          Place Order • ETB {calculateTotal().toFixed(2)}
                        </>
                      )}
                    </Button>
                    {cart.length === 0 && (
                      <p className="text-center text-white/60 text-xs mt-2">
                        Add items to your cart to place an order
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Floating Cart Button */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 right-4 z-50">
          <Button
            onClick={() => setShowCartMobile(true)}
            className="h-16 w-16 rounded-full bg-primary hover:bg-primary/90 shadow-2xl relative animate-bounce"
            size="lg"
          >
            <ShoppingCart className="h-6 w-6" />
            <Badge className="absolute -top-1 -right-1 bg-red-500 text-white border-0 h-6 w-6 flex items-center justify-center p-0 text-xs">
              {cart.length}
            </Badge>
          </Button>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      <Dialog open={showCartMobile} onOpenChange={setShowCartMobile}>
        <DialogContent className="w-[95vw] sm:w-full sm:max-w-[400px] bg-[#932b9e] text-white border-2 border-[#662b9e] max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-4 sm:p-6 border-b border-[#662b9e]">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2 text-white text-xl">
                <ShoppingCart className="h-6 w-6" />
                Your Order ({cart.length})
              </DialogTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCartMobile(false)}
                className="text-white hover:bg-white/10 h-8 w-8 p-0"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </DialogHeader>
          <ScrollArea className="flex-1 px-4 sm:px-6">
            {cart.length === 0 ? (
              <div className="text-center py-12 text-white/80">
                <ShoppingCart className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Your cart is empty</p>
                <p className="text-sm mt-2">Add items from the menu to get started</p>
              </div>
            ) : (
              <div className="space-y-3 py-4">
                {cart.map((cartItem) => (
                  <div 
                    key={cartItem.item._id} 
                    className="flex items-start gap-3 p-3 bg-[#662b9e]/50 rounded-lg border border-[#932b9e]/50"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white">{cartItem.item.name}</div>
                      <div className="text-sm text-white/70 mt-1">
                        ETB {cartItem.item.price.toFixed(2)} × {cartItem.quantity} = ETB {(cartItem.item.price * cartItem.quantity).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(cartItem.item._id, -1)}
                        className="h-8 w-8 p-0 border-white/50 text-white hover:bg-white/10"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="font-bold text-white w-8 text-center">
                        {cartItem.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(cartItem.item._id, 1)}
                        className="h-8 w-8 p-0 border-white/50 text-white hover:bg-white/10"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeFromCart(cartItem.item._id)}
                        className="h-8 w-8 p-0 border-red-500/50 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
          {cart.length > 0 && (
            <div className="p-4 sm:p-6 border-t border-[#662b9e] space-y-4 bg-[#662b9e]/30">
              <div className="space-y-2">
                <div className="flex justify-between text-white">
                  <span>Subtotal:</span>
                  <span className="font-bold">ETB {calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Tax (15%):</span>
                  <span className="font-bold">ETB {calculateTax().toFixed(2)}</span>
                </div>
                <Separator className="bg-purple-500/50" />
                <div className="flex justify-between text-xl font-bold text-white">
                  <span>Total:</span>
                  <span>ETB {calculateTotal().toFixed(2)}</span>
                </div>
              </div>
              <Button
                className="w-full bg-primary hover:bg-primary/90 h-12 text-base font-semibold shadow-lg"
                onClick={() => {
                  setShowCartMobile(false)
                  handleSubmitOrder()
                }}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Place Order • ETB {calculateTotal().toFixed(2)}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Details Dialog */}
      <Dialog open={showPaymentInfo} onOpenChange={setShowPaymentInfo}>
        <DialogContent className="sm:max-w-[600px] bg-[#662b9e] text-white border-2 border-[#932b9e]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Sparkles className="w-5 h-5" />
              Payment Details
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[500px] pr-4">
            <div className="space-y-4">
              {/* Payment Information Section */}
              <div className="bg-[#662b9e] p-5 rounded-xl border-2 border-[#932b9e]">
                <div className="space-y-3">
                  <div className="flex items-center gap-4 p-4 bg-[#662b9e] rounded-lg border-2 border-[#932b9e]">
                    <div className="p-2.5 bg-[#932b9e] rounded-lg flex-shrink-0">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-serif text-white/80 mb-1">Account</p>
                      <p className="font-bold font-serif text-lg text-white">1000123456789</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-[#662b9e] rounded-lg border-2 border-[#932b9e]">
                    <div className="p-2.5 bg-[#932b9e] rounded-lg flex-shrink-0">
                      <MessageCircle className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-serif text-white/80 mb-1">Telegram</p>
                      <p className="font-bold font-serif text-lg text-white">@manyazewal</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-[#662b9e] rounded-lg border-2 border-[#932b9e]">
                    <div className="p-2.5 bg-[#932b9e] rounded-lg flex-shrink-0">
                      <Phone className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-serif text-white/80 mb-1">Phone</p>
                      <p className="font-bold font-serif text-lg text-white">+251 91 062 6529</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-100 dark:bg-yellow-900 p-4 rounded-xl border-2 border-yellow-400 dark:border-yellow-700">
                <p className="text-sm font-serif text-yellow-900 dark:text-yellow-100 leading-relaxed">
                  <strong className="font-bold">Important:</strong> After making the payment, please share the payment screenshot via Telegram to <strong>@manyazewal</strong> for order approval.
                </p>
              </div>

              <div className="bg-[#662b9e] p-5 rounded-xl border-2 border-[#932b9e]">
                <p className="text-sm font-serif text-white/80 mb-2">Order Number:</p>
                <p className="font-mono font-bold text-xl font-serif text-white">{orderNumber}</p>
              </div>
            </div>
          </ScrollArea>
          <div className="flex-shrink-0 pt-4 border-t border-[#932b9e]">
            <Button 
              onClick={() => setShowPaymentInfo(false)} 
              className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-serif font-bold text-base shadow-lg hover:shadow-xl transition-all duration-300"
            >
              Got it, I'll send the payment screenshot
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Code Scanner Dialog - Only show when NOT in manual order mode */}
      <Dialog open={showQRScanner && orderMode !== "manual"} onOpenChange={(open) => {
        // Prevent opening QR scanner when in manual order mode
        if (orderMode === "manual") {
          setShowQRScanner(false)
          return
        }
        setShowQRScanner(open)
      }}>
        <DialogContent className="sm:max-w-[450px] bg-[#662b9e] text-white border-2 border-[#932b9e] p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="flex items-center gap-2 text-white text-2xl">
              <QrCode className="w-6 h-6" />
              QR Code Scanner
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-0">
            {/* QR Code Scanner Viewport */}
            <div className="relative bg-black w-full aspect-square flex items-center justify-center">
              {/* Scanner Frame */}
              <div className="absolute inset-0 flex items-center justify-center">
                {/* Corner brackets for scanner frame */}
                <div className="relative w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64">
                  {/* Top-left corner */}
                  <div className="absolute top-0 left-0 w-16 h-16">
                    <div className="absolute top-0 left-0 w-8 h-2 bg-white"></div>
                    <div className="absolute top-0 left-0 w-2 h-8 bg-white"></div>
                  </div>
                  {/* Top-right corner */}
                  <div className="absolute top-0 right-0 w-16 h-16">
                    <div className="absolute top-0 right-0 w-8 h-2 bg-white"></div>
                    <div className="absolute top-0 right-0 w-2 h-8 bg-white"></div>
                  </div>
                  {/* Bottom-left corner */}
                  <div className="absolute bottom-0 left-0 w-16 h-16">
                    <div className="absolute bottom-0 left-0 w-8 h-2 bg-white"></div>
                    <div className="absolute bottom-0 left-0 w-2 h-8 bg-white"></div>
                  </div>
                  {/* Bottom-right corner */}
                  <div className="absolute bottom-0 right-0 w-16 h-16">
                    <div className="absolute bottom-0 right-0 w-8 h-2 bg-white"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-8 bg-white"></div>
                  </div>
                  
                  {/* Scanning line animation */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-white/50 animate-pulse"></div>
                </div>
              </div>
              
              {/* QR Code Pattern Overlay (visual representation) */}
              <div className="absolute inset-0 opacity-10">
                <div className="grid grid-cols-8 gap-1 p-8">
                  {Array.from({ length: 64 }).map((_, i) => (
                    <div
                      key={i}
                      className={`aspect-square ${
                        Math.random() > 0.5 ? 'bg-white' : 'bg-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>
              
              {/* Center QR Icon */}
              <div className="relative z-10 text-center">
                <QrCode className="h-24 w-24 sm:h-32 sm:w-32 mx-auto text-white/20" strokeWidth={1.5} />
                <p className="text-white/60 text-xs sm:text-sm mt-2 sm:mt-4 px-2 sm:px-4">
                  Position QR code within frame
                </p>
              </div>
              
              {/* Overlay instructions */}
              <div className="absolute bottom-2 sm:bottom-4 left-2 sm:left-4 right-2 sm:right-4 text-center">
                <p className="text-white/80 text-xs bg-black/50 px-2 sm:px-3 py-1 sm:py-2 rounded">
                  Scan the QR code on your table
                </p>
              </div>
            </div>
            
            {/* Input Section */}
            <div className="p-4 sm:p-6 bg-[#662b9e] space-y-3 sm:space-y-4">
              <div className="text-center mb-3 sm:mb-4">
                <p className="text-white/80 text-xs sm:text-sm">
                  Or enter the QR code URL or table number manually
                </p>
              </div>
              
              <div>
                <Label htmlFor="qrInput" className="text-white mb-2 block text-xs sm:text-sm">
                  QR Code / Table Number
                </Label>
                <Input
                  id="qrInput"
                  type="text"
                  placeholder="Paste URL or enter table number"
                  className="bg-[#932b9e] border-[#662b9e] text-white placeholder:text-white h-11 sm:h-12 text-sm sm:text-base"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      handleQRScan()
                    }
                  }}
                  autoFocus
                />
              </div>
              
              {scannerError && (
                <div className="p-2 sm:p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
                  <p className="text-red-300 text-xs sm:text-sm">{scannerError}</p>
                </div>
              )}
              
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <Button
                  onClick={() => {
                    setShowQRScanner(false)
                    setScannerError("")
                  }}
                  variant="outline"
                  className="flex-1 text-white border-white/50 hover:bg-white/10 h-11 text-sm sm:text-base"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleQRScan}
                  className="flex-1 bg-primary hover:bg-primary/90 h-11 text-sm sm:text-base"
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Scan & Continue
                </Button>
              </div>
              
              <div className="text-center pt-2">
                <Button
                  variant="link"
                  onClick={() => {
                    setShowQRScanner(false)
                    setScannerError("")
                    setTimeout(() => {
                      document.getElementById("tableInput")?.focus()
                    }, 100)
                  }}
                  className="text-white/60 hover:text-white text-xs sm:text-sm"
                >
                  Use Walk-In Order instead
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Code Display Popup - Only show when NOT in manual order mode */}
      <Dialog open={showQRCodePopup && orderMode !== "manual"} onOpenChange={(open) => {
        // Prevent opening QR popup when in manual order mode
        if (orderMode === "manual") {
          setShowQRCodePopup(false)
          return
        }
        setShowQRCodePopup(open)
      }}>
        <DialogContent className="w-[95vw] sm:w-full sm:max-w-[400px] bg-[#662b9e] text-white border-2 border-[#932b9e]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white text-lg sm:text-xl md:text-2xl">
              <QrCode className="w-5 h-5 sm:w-6 sm:h-6" />
              Table QR Code
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-[#932b9e] p-4 sm:p-6 rounded-lg border-2 border-[#662b9e] text-center">
              <div className="relative inline-block mb-3 sm:mb-4">
                {/* Colorful gradient background */}
                <div className="bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 p-3 sm:p-4 md:p-5 rounded-2xl shadow-2xl">
                  <div className="bg-white p-2 sm:p-3 md:p-4 rounded-xl">
                    {/* Actual QR Code Image */}
                    {qrCodeImage ? (
                      <div className="relative">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCodeImage)}&color=000000&bgcolor=ffffff`}
                          alt="QR Code"
                          className="h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48 rounded-lg"
                        />
                        {/* Gradient overlay for colorful effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-400/30 via-purple-500/30 to-pink-500/30 rounded-lg mix-blend-multiply pointer-events-none"></div>
                        {/* Center decorative icon with gradient */}
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                          <div className="bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 rounded-full p-1.5 sm:p-2 md:p-2.5 shadow-lg border-2 border-white">
                            <Utensils className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-white" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        {/* Gradient overlay for colorful QR effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-400/40 via-purple-500/40 to-pink-500/40 rounded-lg mix-blend-multiply"></div>
                        <QrCode className="h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48 text-black relative z-10" strokeWidth={1.5} />
                        {/* Center decorative icon with gradient */}
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                          <div className="bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 rounded-full p-1.5 sm:p-2 md:p-2.5 shadow-lg border-2 border-white">
                            <Utensils className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-white" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-white/80 text-xs sm:text-sm md:text-base mb-2">
                Scan this QR code with your phone's camera
              </p>
              <p className="text-white/60 text-xs sm:text-sm">
                Or share this code with others at your table
              </p>
            </div>
            
            <div className="bg-[#662b9e] p-3 sm:p-4 rounded-lg border border-[#932b9e]">
              <Label className="text-white/80 text-xs sm:text-sm mb-2 block">QR Code URL</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={`${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=YOUR_TABLE`}
                  readOnly
                  className="bg-[#932b9e] border-[#662b9e] text-white text-xs sm:text-sm flex-1 h-9 sm:h-10"
                />
                <Button
                  onClick={() => {
                    const url = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/order/qr?table=YOUR_TABLE`
                    navigator.clipboard.writeText(url)
                    toast.success("URL copied to clipboard!")
                  }}
                  variant="outline"
                  size="sm"
                  className="text-white border-white/50 hover:bg-white/10 h-9 sm:h-10 text-xs sm:text-sm"
                >
                  Copy
                </Button>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => setShowQRCodePopup(false)}
                variant="outline"
                className="flex-1 text-white border-white/50 hover:bg-white/10 h-10 sm:h-11 text-sm sm:text-base"
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  setShowQRCodePopup(false)
                  setShowQRScanner(true)
                }}
                className="flex-1 bg-primary hover:bg-primary/90 h-10 sm:h-11 text-sm sm:text-base"
              >
                <QrCode className="h-4 w-4 mr-2" />
                Scan Instead
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Exported page component wrapped in Suspense to satisfy Next.js requirements
export default function QROrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/10">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    }>
      <QROrderPageContent />
    </Suspense>
  )
}
