'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, ChevronDown, ChevronUp, Clock, DollarSign, Tag, Utensils, Grid, List, ShoppingCart, Plus, Minus, Trash2, CheckCircle2, Phone, User, MessageCircle, Star, Sparkles } from 'lucide-react'
import { NavBar } from '@/components/NavBar'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { useLocale } from "@/lib/locale-context"

interface Category {
  _id: string
  name: string
  description: string
  type: string
  imageUrl: string
}

interface NutritionalInfo {
  calories: number
  protein: number
  carbohydrates: number
  fat: number
}

interface Item {
  _id: string
  name: string
  description: string
  categoryId: string
  price: number
  imageUrl: string
  preparationTime: number
  nutritionalInfo?: NutritionalInfo
  isActive: boolean
  isFeatured: boolean
}

interface CartItem extends Item {
  quantity: number
}

export default function ItemMenu() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [filteredItems, setFilteredItems] = useState<Item[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState<keyof Item>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [tableNumber, setTableNumber] = useState<string>('')
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [showPaymentInfo, setShowPaymentInfo] = useState(false)
  const [orderNumber, setOrderNumber] = useState<string>('')
  const [orderItems, setOrderItems] = useState<CartItem[]>([])
  const [orderTotal, setOrderTotal] = useState(0)
  const { data: session } = useSession()

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, itemsRes] = await Promise.all([
          fetch('/api/item-category'),
          fetch('/api/items')
        ])

        if (!categoriesRes.ok || !itemsRes.ok) {
          throw new Error('Failed to fetch data')
        }

        const categoriesData = await categoriesRes.json()
        const itemsData = await itemsRes.json()

        setCategories(categoriesData.data)
        setItems(itemsData.items)
        setFilteredItems(itemsData.items)
        setLoading(false)
      } catch (err) {
        setError('An error occurred while fetching data')
        toast.error('Failed to load menu items. Please refresh the page.')
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    let result = items

    if (selectedCategory) {
      result = result.filter(item => item.categoryId === selectedCategory)
    }

    if (searchTerm) {
      result = result.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      if (aVal === undefined || bVal === undefined) return 0
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

    setFilteredItems(result)
  }, [items, selectedCategory, searchTerm, sortField, sortDirection])

  const handleSort = (field: keyof Item) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const addToCart = (item: Item) => {
    if (!session) {
      toast.error(L("Please login or signup to add items to cart", "እቃዎችን ወደ ጋሪ ለማከል እባክዎን ይግቡ ወይም ይመዝገቡ።"))
      return
    }
    setCart((prev) => {
      const existing = prev.find((i) => i._id === item._id)
      if (existing) {
        return prev.map((i) => 
          i._id === item._id ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [...prev, { ...item, quantity: 1 }]
    })
    toast.success(L(`Added ${item.name} to cart`, `${item.name} ወደ ጋሪ ታክሏል።`), {
      style: {
        fontFamily: 'Times New Roman, serif',
      }
    })
  }

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item._id !== itemId))
    toast.success(L("Item removed from cart", "እቃው ከጋሪው ተወግዷል።"), {
      style: {
        fontFamily: 'Times New Roman, serif',
      }
    })
  }

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeFromCart(itemId)
      return
    }
    setCart((prev) => 
      prev.map((item) => 
        item._id === itemId ? { ...item, quantity: newQuantity } : item
      )
    )
  }

  const handlePlaceOrder = async () => {
    if (!session) {
      toast.error("Please login to place an order")
      return
    }

    if (cart.length === 0) {
      toast.error("Your cart is empty")
      return
    }

    if (!tableNumber || tableNumber.trim() === '') {
      toast.error("Please enter a table number")
      return
    }

    setIsPlacingOrder(true)

    try {
      const orderData = {
        items: cart.map((item) => ({
          itemId: item._id,
          quantity: item.quantity,
        })),
        tableNumber: tableNumber.trim(),
        discount: 0,
        status: "AWAITING_APPROVAL",
        paymentMethod: "MOBILE_PAYMENT",
      }

      const response = await fetch('/api/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to place order')
      }

      // Store order details before clearing cart
      setOrderItems([...cart])
      setOrderTotal(total)
      setOrderNumber(data.orderNumber || data.orderId || 'ORDER-' + Date.now())
      setShowPaymentInfo(true)
      setCart([])
      setTableNumber('')
      setIsCartOpen(false)
      toast.success("Order placed successfully! Please check payment details.")
    } catch (error: any) {
      toast.error(error.message || "Failed to place order. Please try again.")
    } finally {
      setIsPlacingOrder(false)
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = subtotal * 0.15
  const total = subtotal + tax

  const ItemCard = ({ item }: { item: Item }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <Card className="h-full overflow-hidden border-2 border-[#662b9e] bg-gradient-to-br from-[#932b9e] via-[#7a2a8a] to-[#662b9e] shadow-xl hover:shadow-2xl transition-all duration-500 group relative">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        <div className="relative overflow-hidden">
          {item.isFeatured && (
            <motion.div 
              className="absolute top-3 left-3 z-10"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.5, type: "spring" }}
            >
              <Badge className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white border-0 shadow-xl animate-pulse">
                <Star className="w-3 h-3 mr-1 fill-current text-white" />
                <span className="text-white font-bold">Featured</span>
              </Badge>
            </motion.div>
          )}
          <CardHeader className="p-0">
            <div className="relative overflow-hidden group/image">
              <Image
                src={item.imageUrl || "/placeholder.svg"}
                alt={item.name}
                width={400}
                height={300}
                className={`w-full object-cover transition-all duration-700 group-hover/image:scale-125 group-hover/image:brightness-110 ${viewMode === 'grid' ? 'h-56' : 'h-48'}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="absolute inset-0 bg-gradient-to-br from-[#662b9e]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </div>
          </CardHeader>
        </div>
        <div className="flex flex-col flex-1">
          <CardContent className="p-5 flex-grow">
            <CardTitle className="text-2xl font-bold mb-3 font-serif text-gray-900 dark:text-gray-100 leading-tight">
              {item.name}
            </CardTitle>
            <CardDescription className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2 font-serif leading-relaxed">
              {item.description}
            </CardDescription>
            <div className="flex justify-between items-center mb-4">
              <div className="flex flex-col">
                <span className="text-2xl font-bold font-serif text-green-700 dark:text-green-400">
                  {item.price.toLocaleString()} ETB
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-400 font-serif">per item</span>
              </div>
              <Badge className="flex items-center gap-1.5 px-3 py-1.5 border-2 font-serif border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-semibold font-serif text-gray-900 dark:text-gray-100">{item.preparationTime} min</span>
              </Badge>
            </div>
          </CardContent>
          <CardFooter className="p-5 pt-0 flex gap-3">
            <Button 
              onClick={() => addToCart(item)} 
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-serif font-semibold shadow-lg hover:shadow-2xl transition-all duration-300 h-11 text-base hover:scale-105 active:scale-95"
              disabled={!item.isActive}
            >
              <Plus className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:rotate-90" />
              Add to Cart
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  className="border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 font-serif font-semibold h-11 px-4 transition-colors"
                >
                  Details
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] font-serif bg-[#662b9e] border-2 border-[#932b9e]">
                <DialogHeader>
                  <DialogTitle className="text-3xl font-bold font-serif text-white mb-2">
                    {item.name || "Menu Item Details"}
                  </DialogTitle>
                  <DialogDescription asChild>
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="relative overflow-hidden rounded-xl">
                          <Image
                            src={item.imageUrl || "/placeholder.svg"}
                            alt={item.name}
                            width={600}
                            height={400}
                            className="w-full h-72 object-cover rounded-xl shadow-lg"
                          />
                        </div>
                        <div className="space-y-4">
                          <div className="text-white/90 leading-relaxed text-base font-serif bg-[#932b9e] p-3 rounded-lg">
                            {item.description}
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3 p-3 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                              <DollarSign className="w-6 h-6 text-white" />
                              <div>
                                <p className="text-xs text-white/80 font-serif">Price</p>
                                <p className="font-bold text-lg font-serif text-white">{item.price.toLocaleString()} ETB</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                              <Clock className="w-6 h-6 text-white" />
                              <div>
                                <p className="text-xs text-white/80 font-serif">Prep Time</p>
                                <p className="font-bold text-lg font-serif text-white">{item.preparationTime} mins</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                              <Tag className="w-6 h-6 text-white" />
                              <div>
                                <p className="text-xs text-white/80 font-serif">Category</p>
                                <p className="font-bold text-lg font-serif text-white">{categories.find(c => c._id === item.categoryId)?.name || 'N/A'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                              <Utensils className="w-6 h-6 text-white" />
                              <div>
                                <p className="text-xs text-white/80 font-serif">Serves</p>
                                <p className="font-bold text-lg font-serif text-white">1 person</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Tabs defaultValue="nutrition" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 bg-[#932b9e] border-2 border-[#662b9e]">
                          <TabsTrigger value="nutrition" className="font-serif font-semibold text-white data-[state=active]:bg-[#662b9e]">Nutrition</TabsTrigger>
                          <TabsTrigger value="reviews" className="font-serif font-semibold text-white data-[state=active]:bg-[#662b9e]">Reviews</TabsTrigger>
                        </TabsList>
                        <TabsContent value="nutrition" className="mt-4">
                          {item.nutritionalInfo ? (
                            <div className="grid grid-cols-2 gap-4">
                              <div className="flex items-center justify-between p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                                <span className="font-serif text-white/90">Calories:</span>
                                <span className="font-bold font-serif text-lg text-white">{item.nutritionalInfo.calories || 'N/A'}</span>
                              </div>
                              <div className="flex items-center justify-between p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                                <span className="font-serif text-white/90">Protein:</span>
                                <span className="font-bold font-serif text-lg text-white">{item.nutritionalInfo.protein || 'N/A'}g</span>
                              </div>
                              <div className="flex items-center justify-between p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                                <span className="font-serif text-white/90">Carbohydrates:</span>
                                <span className="font-bold font-serif text-lg text-white">{item.nutritionalInfo.carbohydrates || 'N/A'}g</span>
                              </div>
                              <div className="flex items-center justify-between p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                                <span className="font-serif text-white/90">Fat:</span>
                                <span className="font-bold font-serif text-lg text-white">{item.nutritionalInfo.fat || 'N/A'}g</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-8 text-white/80 font-serif">
                              Nutritional information not available for this item.
                            </div>
                          )}
                        </TabsContent>
                        <TabsContent value="reviews" className="mt-4">
                          <div className="text-center py-8 text-white/80 font-serif">
                            Customer reviews coming soon...
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  </DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>
          </CardFooter>
        </div>
      </Card>
    </motion.div>
  )

  return (
    <div className="min-h-screen bg-transparent" style={{ fontFamily: 'Times New Roman, serif' }}>
      <NavBar />
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Hero Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div>
              <h1 className="text-5xl md:text-6xl font-bold mb-3 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-gray-100 dark:via-gray-200 dark:to-gray-100 bg-clip-text text-transparent font-serif tracking-tight">
                {L("Our Menu", "የእኛ ምናሌ")}
              </h1>
              <p className="text-lg text-gray-600 dark:text-gray-400 font-serif italic">
                {L("Discover our exquisite selection of culinary delights", "ውብ እና ጣፋጭ ምግቦቻችንን ያግኙ።")}
              </p>
            </div>
            <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
              <SheetTrigger asChild>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button 
                    className="relative bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 shadow-lg hover:shadow-xl transition-all duration-300 font-serif font-semibold text-base px-6 py-6"
                  >
                    <ShoppingCart className="w-5 h-5 mr-2" />
                    {L("Shopping Cart", "የግዢ ጋሪ")}
                    {cart.length > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full w-7 h-7 flex items-center justify-center text-xs font-bold shadow-lg"
                      >
                        {cart.length}
                      </motion.span>
                    )}
                  </Button>
                </motion.div>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md font-serif" {...({} as any)}>
                <SheetHeader className="border-b pb-4 mb-4">
                  <SheetTitle className="text-2xl font-bold font-serif">
                    {L("Shopping Cart", "የግዢ ጋሪ")}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col h-[calc(100vh-120px)]">
                  {cart.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <ShoppingCart className="w-20 h-20 text-gray-300 dark:text-gray-700 mb-4" />
                      <p className="text-gray-500 dark:text-gray-400 text-lg font-serif">
                        {L("Your cart is empty", "ጋሪዎ ባዶ ነው።")}
                      </p>
                      <p className="text-gray-400 dark:text-gray-500 text-sm font-serif mt-2">
                        {L("Add items to get started", "ለመጀመር እቃዎችን ወደ ጋሪዎ ያክሉ።")}
                      </p>
                    </div>
                  ) : (
                    <>
                      <ScrollArea className="flex-1 pr-4">
                        <div className="space-y-4">
                          {cart.map((item) => (
                            <motion.div
                              key={item._id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                            >
                              <Card className="border-2 border-[#662b9e] bg-[#932b9e] shadow-md hover:shadow-lg transition-shadow">
                                <CardContent className="p-4">
                                  <div className="flex gap-4">
                                    <div className="relative overflow-hidden rounded-lg">
                                      <Image
                                        src={item.imageUrl || "/placeholder.svg"}
                                        alt={item.name}
                                        width={90}
                                        height={90}
                                        className="rounded-lg object-cover w-20 h-20"
                                      />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <h3 className="font-bold text-base font-serif text-gray-900 dark:text-gray-100 mb-1 truncate">
                                        {item.name}
                                      </h3>
                                      <p className="text-sm font-serif text-gray-600 dark:text-gray-400 mb-3">
                                        {item.price.toLocaleString()} ETB × {item.quantity}
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <Button
                                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                                          className="h-8 w-8 p-0 border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 font-serif"
                                        >
                                          <Minus className="w-4 h-4" />
                                        </Button>
                                        <span className="w-10 text-center font-bold font-serif text-gray-900 dark:text-gray-100">
                                          {item.quantity}
                                        </span>
                                        <Button
                                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                          className="h-8 w-8 p-0 border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 font-serif"
                                        >
                                          <Plus className="w-4 h-4" />
                                        </Button>
                                        <Button
                                          onClick={() => removeFromCart(item._id)}
                                          className="ml-auto text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950 h-8 w-8 p-0 bg-transparent border-0"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </motion.div>
                          ))}
                        </div>
                      </ScrollArea>
                      <div className="border-t-2 border-gray-200 dark:border-gray-800 pt-6 mt-6 space-y-4">
                        <div className="space-y-3 bg-gray-50 dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-800">
                          <div className="flex justify-between items-center">
                            <span className="font-serif text-gray-700 dark:text-gray-300">Subtotal:</span>
                            <span className="font-bold font-serif text-lg text-gray-900 dark:text-gray-100">{subtotal.toLocaleString()} ETB</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="font-serif text-gray-700 dark:text-gray-300">Tax (15%):</span>
                            <span className="font-bold font-serif text-lg text-gray-900 dark:text-gray-100">{tax.toLocaleString()} ETB</span>
                          </div>
                          <div className="border-t-2 border-gray-300 dark:border-gray-700 pt-3 mt-3">
                            <div className="flex justify-between items-center">
                              <span className="font-bold font-serif text-xl text-gray-900 dark:text-gray-100">Total:</span>
                              <span className="font-bold font-serif text-2xl text-green-700 dark:text-green-400">
                                {total.toLocaleString()} ETB
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Payment Information Section */}
                        <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-xl border-2 border-blue-300 dark:border-blue-700 shadow-md">
                          <div className="flex items-center gap-2 mb-3">
                            <Sparkles className="w-5 h-5 text-blue-700 dark:text-blue-300" />
                            <h4 className="font-bold text-base font-serif text-blue-900 dark:text-blue-100">Payment Details</h4>
                          </div>
                          <div className="space-y-2.5 text-sm">
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 bg-blue-200 dark:bg-blue-900 rounded-lg">
                                <User className="w-4 h-4 text-blue-700 dark:text-blue-300" />
                              </div>
                              <span className="font-serif text-blue-900 dark:text-blue-100">
                                Account: <strong className="font-bold">manyazewal</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 bg-blue-200 dark:bg-blue-900 rounded-lg">
                                <MessageCircle className="w-4 h-4 text-blue-700 dark:text-blue-300" />
                              </div>
                              <span className="font-serif text-blue-900 dark:text-blue-100">
                                Telegram: <strong className="font-bold">@manyazewal</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 bg-blue-200 dark:bg-blue-900 rounded-lg">
                                <Phone className="w-4 h-4 text-blue-700 dark:text-blue-300" />
                              </div>
                              <span className="font-serif text-blue-900 dark:text-blue-100">
                                Phone: <strong className="font-bold">+251 91 062 6529</strong>
                              </span>
                            </div>
                          </div>
                          <p className="text-xs font-serif text-blue-800 dark:text-blue-200 mt-3 pt-3 border-t border-blue-300 dark:border-blue-700">
                            💡 After payment, share screenshot via Telegram for approval
                          </p>
                        </div>

                        <Input
                          placeholder="Enter Table Number"
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          required
                          className="h-12 text-base font-serif border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800"
                        />
                        <Button 
                          onClick={handlePlaceOrder} 
                          className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-serif font-bold text-base shadow-lg hover:shadow-xl transition-all duration-300"
                          disabled={isPlacingOrder || !session}
                        >
                          {isPlacingOrder ? (
                            <>
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"
                              />
                              Submitting...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-5 h-5 mr-2" />
                              Submit for Approval
                            </>
                          )}
                        </Button>
                        {!session && (
                          <p className="text-sm text-red-600 dark:text-red-400 text-center font-serif font-semibold">
                            Please login to place an order
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </motion.div>

        {/* Payment Information Dialog */}
        <Dialog open={showPaymentInfo} onOpenChange={setShowPaymentInfo}>
          <DialogContent className="sm:max-w-[650px] max-h-[95vh] flex flex-col font-serif bg-[#662b9e] border-2 border-[#932b9e]">
            <DialogHeader className="flex-shrink-0">
              <div className="flex items-center gap-3 mb-2">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
                >
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </motion.div>
                <DialogTitle className="text-2xl font-bold font-serif text-white">
                  Order Submitted Successfully!
                </DialogTitle>
              </div>
              <DialogDescription className="text-base font-serif text-white/80 pt-2">
                Your order has been submitted and is awaiting approval. Please complete the payment to proceed.
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="flex-1 pr-4 max-h-[calc(95vh-200px)]">
              <div className="space-y-6 py-4">
                {/* Order Items Summary */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#932b9e] p-5 rounded-xl border-2 border-[#662b9e] shadow-lg"
                >
                  <h3 className="font-bold text-lg font-serif text-white mb-4">Order Summary</h3>
                  <div className="space-y-3">
                    {orderItems.map((item) => (
                      <div key={item._id} className="flex items-center gap-3 p-3 bg-[#662b9e] rounded-lg border-2 border-[#932b9e]">
                        <div className="relative overflow-hidden rounded-lg w-16 h-16 flex-shrink-0">
                          <Image
                            src={item.imageUrl || "/placeholder.svg"}
                            alt={item.name}
                            width={64}
                            height={64}
                            className="rounded-lg object-cover w-full h-full"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm font-serif text-white truncate">{item.name}</h4>
                          <p className="text-xs font-serif text-white/80">
                            {item.price.toLocaleString()} ETB × {item.quantity}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold font-serif text-base text-white">
                            {(item.price * item.quantity).toLocaleString()} ETB
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t-2 border-[#662b9e] space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-serif text-white/90">Subtotal:</span>
                      <span className="font-bold font-serif text-base text-white">
                        {orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toLocaleString()} ETB
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-serif text-white/90">Tax (15%):</span>
                      <span className="font-bold font-serif text-base text-white">
                        {(orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0) * 0.15).toLocaleString()} ETB
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t-2 border-[#662b9e]">
                      <span className="font-bold font-serif text-lg text-white">Total:</span>
                      <span className="font-bold font-serif text-xl text-white">
                        {orderTotal.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Payment Information Section */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-[#662b9e] p-5 rounded-xl border-2 border-[#932b9e] shadow-lg"
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-white" />
                    <h3 className="font-bold text-lg font-serif text-white">Payment Details</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                      <div className="p-2.5 bg-[#662b9e] rounded-lg flex-shrink-0">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-serif text-white/80 mb-1">Account</p>
                        <p className="font-bold font-serif text-lg text-white">1000123456789</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                      <div className="p-2.5 bg-[#662b9e] rounded-lg flex-shrink-0">
                        <MessageCircle className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-serif text-white/80 mb-1">Telegram</p>
                        <p className="font-bold font-serif text-lg text-white">@manyazewal</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-[#932b9e] rounded-lg border-2 border-[#662b9e]">
                      <div className="p-2.5 bg-[#662b9e] rounded-lg flex-shrink-0">
                        <Phone className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-serif text-white/80 mb-1">Phone</p>
                        <p className="font-bold font-serif text-lg text-white">+251 91 062 6529</p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Payment Instructions */}
                <div className="bg-yellow-100 dark:bg-yellow-900 p-4 rounded-xl border-2 border-yellow-400 dark:border-yellow-700 shadow-md">
                  <p className="text-sm font-serif text-yellow-900 dark:text-yellow-100 leading-relaxed">
                    <strong className="font-bold">Important:</strong> After making the payment, please share the payment screenshot via Telegram to <strong>@manyazewal</strong> for order approval.
                  </p>
                </div>

                {/* Order Number */}
                <div className="bg-[#932b9e] p-5 rounded-xl border-2 border-[#662b9e]">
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
        
        {/* Search and Filter Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="sticky top-4 z-10 bg-white dark:bg-gray-950 rounded-2xl shadow-xl border-2 border-gray-300 dark:border-gray-700 p-6 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-grow">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Search for dishes, ingredients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-12 text-base font-serif border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 rounded-xl"
              />
            </div>
            <Select onValueChange={(value: string) => setSelectedCategory(value === 'all' ? null : value)}>
              <SelectTrigger className="w-full md:w-[220px] h-12 text-base font-serif border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent className="font-serif bg-white dark:bg-gray-800">
                <SelectItem value="all" className="text-gray-900 dark:text-gray-100">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id} className="text-gray-900 dark:text-gray-100">
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => handleSort('name')}
              className={`flex items-center gap-2 font-serif font-semibold h-9 px-4 border-2 transition-colors ${
                sortField === 'name' 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                  : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              Name
              {sortField === 'name' && (sortDirection === 'asc' ? <ChevronUp size={16} className="text-white" /> : <ChevronDown size={16} className="text-white" />)}
            </Button>
            <Button
              onClick={() => handleSort('price')}
              className={`flex items-center gap-2 font-serif font-semibold h-9 px-4 border-2 transition-colors ${
                sortField === 'price' 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                  : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              Price
              {sortField === 'price' && (sortDirection === 'asc' ? <ChevronUp size={16} className="text-white" /> : <ChevronDown size={16} className="text-white" />)}
            </Button>
            <Button
              onClick={() => handleSort('preparationTime')}
              className={`flex items-center gap-2 font-serif font-semibold h-9 px-4 border-2 transition-colors ${
                sortField === 'preparationTime' 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                  : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              Prep Time
              {sortField === 'preparationTime' && (sortDirection === 'asc' ? <ChevronUp size={16} className="text-white" /> : <ChevronDown size={16} className="text-white" />)}
            </Button>
            <div className="ml-auto flex gap-2">
              <Button
                onClick={() => setViewMode('grid')}
                className={`h-9 w-9 p-0 font-serif border-2 transition-colors ${
                  viewMode === 'grid' 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Grid size={18} />
              </Button>
              <Button
                onClick={() => setViewMode('list')}
                className={`h-9 w-9 p-0 font-serif border-2 transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <List size={18} />
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Items Grid */}
        <ScrollArea className="h-[calc(100vh-400px)]">
          {loading ? (
            <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
              {[...Array(8)].map((_, index) => (
                <Card key={index} className={`h-full ${viewMode === 'list' ? 'flex' : ''} border-2`}>
                  <CardHeader className={`p-0 ${viewMode === 'list' ? 'w-1/3' : ''}`}>
                    <Skeleton className={`w-full ${viewMode === 'grid' ? 'h-56 rounded-t-lg' : 'h-full rounded-l-lg'}`} />
                  </CardHeader>
                  <div className={`flex flex-col ${viewMode === 'list' ? 'w-2/3' : ''}`}>
                    <CardContent className="p-5">
                      <Skeleton className="h-7 w-3/4 mb-3" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-5/6 mb-4" />
                      <Skeleton className="h-6 w-1/2" />
                    </CardContent>
                    <CardFooter className="p-5 pt-0">
                      <Skeleton className="h-11 w-full" />
                    </CardFooter>
                  </div>
                </Card>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <div className="bg-red-50 dark:bg-red-950 border-2 border-red-300 dark:border-red-700 rounded-xl p-6 max-w-md mx-auto">
                <div className="text-red-700 dark:text-red-300 text-xl font-serif font-bold mb-2">{error}</div>
                <p className="text-red-600 dark:text-red-400 font-serif">Please try again later</p>
              </div>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-20">
              <Utensils className="w-20 h-20 text-gray-300 dark:text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 text-xl font-serif font-bold mb-2">No items found</p>
              <p className="text-gray-400 dark:text-gray-500 font-serif">Try adjusting your search or filters</p>
            </div>
          ) : (
            <motion.div
              layout
              className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}
            >
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, index) => (
                  <motion.div
                    key={item._id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <ItemCard item={item} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </ScrollArea>
      </main>
    </div>
  )
}
