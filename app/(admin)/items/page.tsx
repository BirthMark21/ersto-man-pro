"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useForm, useFieldArray, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Toaster, toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, Plus, Edit, Trash2, Clock, Utensils, Star, Save, X, Tag, Loader2, Eye, ChefHat, Menu, ArrowUpDown, Filter, Coffee } from 'lucide-react'
import { useDebouncedCallback } from "use-debounce"
import { api } from "@/utils/api"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useLocale } from "@/lib/locale-context"

// Define MenuItem as a frontend type that includes the necessary properties for the component
interface MenuItem {
  _id?: string;
  id?: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  category?: string; 
  imageUrl?: string;
  image?: string;
  requiredStock: {
    stockId: string;
    quantity: number;
  }[];
  nutritionalInfo: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
  };
  preparationTime: number;
  isActive: boolean;
  isFeatured: boolean;
}

// Validation schema for form
const ItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  categoryId: z.string().min(1, "Category is required"),
  price: z.number().min(0, "Price must be positive"),
  imageUrl: z.string().optional(),
  requiredStock: z.array(
    z.object({
      stockId: z.string(),
      quantity: z.number().min(0, "Quantity must be positive"),
    }),
  ),
  nutritionalInfo: z.object({
    calories: z.number().min(0),
    protein: z.number().min(0),
    carbohydrates: z.number().min(0),
    fat: z.number().min(0),
  }),
  preparationTime: z.number().min(0),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
})

type ItemCategory = {
  _id: string
  name: string
}

type Stock = {
  _id: string
  name: string
}

// Main component
export default function RestaurantMenuManagement() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  const [categories, setCategories] = useState<ItemCategory[]>([])
  const [stocks, setStocks] = useState<Stock[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [filteredItems, setFilteredItems] = useState<MenuItem[]>([])
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isViewDetailsOpen, setIsViewDetailsOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(8)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MenuItem>({
    resolver: zodResolver(ItemSchema),
    defaultValues: {
      requiredStock: [{ stockId: "", quantity: 0 }],
      nutritionalInfo: { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
      isActive: true,
      isFeatured: false,
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "requiredStock",
  })

  const debouncedSearch = useDebouncedCallback((value) => {
    setSearchTerm(value)
  }, 300)

  const debouncedPriceRange = useDebouncedCallback((value) => {
    setPriceRange(value)
  }, 300)

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const [categoriesData, stocksData, menuItemsData] = await Promise.all([
          api.fetchItemCategories(),
          api.fetchStocks(),
          api.fetchMenuItems(),
        ])
        setCategories(categoriesData.data)
        setStocks(stocksData.data)
        setMenuItems(menuItemsData.items)
        setFilteredItems(menuItemsData.items)
      } catch (error) {
        console.error("Failed to fetch data:", error)
        setError("Failed to load data. Please try again later.")
        toast.error("Failed to fetch data")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    const filtered = menuItems.filter((item) => {
      const matchesSearch = searchTerm === "" || item.name.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = categoryFilter === "all" || item.categoryId === categoryFilter
      const matchesPrice = item.price >= priceRange[0] && item.price <= priceRange[1]
      return matchesSearch && matchesCategory && matchesPrice
    })
    setFilteredItems(filtered)
    setCurrentPage(1)
  }, [searchTerm, categoryFilter, priceRange, menuItems])

  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem)

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber)

  const handleCreateOrUpdate = async (data: MenuItem) => {
    setIsLoading(true)
    setError(null)
    try {
      // Prepare data for API by adapting to expected format
      const apiMenuItem = {
        ...data,
        category: data.categoryId,
        image: data.imageUrl || '/placeholder.svg',
      };
      
      if (selectedItem) {
        await api.updateMenuItem(selectedItem._id!, apiMenuItem)
        toast.success("Item updated successfully")
      } else {
        await api.createMenuItem(apiMenuItem)
        toast.success("Item created successfully")
      }
      const updatedItems = await api.fetchMenuItems()
      setMenuItems(updatedItems.items)
      setIsDialogOpen(false)
      reset()
    } catch (error) {
      console.error("Error saving item:", error)
      setError("Failed to save item. Please try again.")
      toast.error("An error occurred while saving the item")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    setItemToDelete(id);
    setIsDeleteDialogOpen(true);
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    
    setIsLoading(true);
    setError(null);
    try {
      await api.deleteMenuItem(itemToDelete);
      const updatedItems = await api.fetchMenuItems();
      setMenuItems(updatedItems.items);
      toast.success("Item deleted successfully");
    } catch (error) {
      console.error("Error deleting item:", error);
      setError("Failed to delete item. Please try again.");
      toast.error("An error occurred while deleting the item");
    } finally {
      setIsLoading(false);
      setIsDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  }

  const handleEdit = (item: MenuItem) => {
    setSelectedItem(item)
    reset(item)
    setIsDialogOpen(true)
  }

  const handleViewDetails = (item: MenuItem) => {
    setSelectedItem(item)
    setIsViewDetailsOpen(true)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setValue("imageUrl", reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const watchedImage = watch("imageUrl")

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-gray-50">
        <div className="relative w-20 h-20">
          <div className="absolute inset-0 flex items-center justify-center">
            <ChefHat className="h-8 w-8 text-indigo-600" />
          </div>
          <div className="absolute inset-0 border-4 border-t-indigo-600 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
        <p className="mt-4 text-indigo-800 font-medium">Loading menu items...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-red-50">
        <div className="max-w-md w-full p-8 bg-white rounded-lg shadow-lg">
          <div className="flex items-center justify-center bg-red-100 h-16 w-16 rounded-full mb-4 mx-auto">
            <X className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-center text-2xl font-bold text-red-700 mb-2">Error Loading Data</h2>
          <p className="text-center text-gray-700 mb-6">{error}</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="w-full bg-red-600 hover:bg-red-700"
          >
            <Loader2 className="mr-2 h-4 w-4" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 space-y-8 bg-[#662b9e] min-h-screen">
      <Toaster position="top-right" />
      
      {/* Enhanced header with background and shadow */}
      <div className="bg-[#932b9e] border-2 border-[#662b9e] p-6 rounded-lg shadow-sm mb-8">
        <h1 className="text-4xl font-bold flex items-center text-white">
          <ChefHat className="mr-3 text-white" size={32} />
          {L("Restaurant Menu Management", "የምናሌ አስተዳደር")}
        </h1>
        <p className="text-white/80 mt-2 max-w-2xl">
          {L(
            "Manage your menu items, add new dishes, update prices, and organize your restaurant's offerings.",
            "የምናሌዎን እቃዎች ያስተዳድሩ፣ አዲስ ምግቦች ይጨምሩ፣ ዋጋዎችን ያዘምኑ እና የሬስቶራንቱን ምናሌ ያዋቅሩ።",
          )}
        </p>
      </div>

      {/* Enhanced filter section with card */}
      <Card className="mb-8 bg-[#932b9e] border-2 border-[#662b9e]">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center text-white">
            <Filter className="mr-2 text-white" size={18} />
            {L("Filter & Search Options", "የማጣሪያ እና የፍለጋ አማራጮች")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/70" />
                <Input
                  type="text"
                  placeholder={L("Search items...", "ንጥሎችን ይፈልጉ...")}
                  className="pl-10 w-64 bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                  onChange={(e) => debouncedSearch(e.target.value)}
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px] bg-[#662b9e] border-[#932b9e] text-white">
                  <SelectValue placeholder={L("Filter by category", "በምድብ ይስተናገዱ")} />
                </SelectTrigger>
                <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                  <SelectItem value="all" className="text-white">
                    {L("All Categories", "ሁሉም ምድቦች")}
                  </SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex flex-col space-y-1">
                <Label className="text-sm font-medium text-white">
                  {L("Price Range (ETB)", "የዋጋ ክልል (ብር)")}
                </Label>
                <div className="flex items-center space-x-2">
                  <Slider
                    min={0}
                    max={1000}
                    step={10}
                    value={priceRange}
                    onValueChange={debouncedPriceRange}
                    className="w-[200px]"
                  />
                  <span className="text-sm font-medium bg-gray-100 px-2 py-1 rounded-md min-w-[90px] text-center">
                    {priceRange[0]} - {priceRange[1]} {L("ETB", "ብር")}
                  </span>
                </div>
              </div>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => {
                    setSelectedItem(null)
                    reset()
                  }}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                >
                  <Plus className="mr-2" /> {L("Add New Item", "አዲስ ዕቃ ይጨምሩ")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] max-h-[90vh] bg-[#662b9e] border-2 border-[#932b9e] text-white">
                <DialogHeader>
                  <DialogTitle className="text-white">
                    {selectedItem
                      ? L("Edit Menu Item", "የምናሌ እቃን ያርትዑ")
                      : L("Add New Menu Item", "አዲስ የምናሌ እቃ ይጨምሩ")}
                  </DialogTitle>
                  <DialogDescription className="text-white/80">
                    {selectedItem
                      ? L("Edit the details of the menu item.", "የምናሌ እቃውን ዝርዝር ያርትዑ።")
                      : L("Add a new item to your menu.", "ወደ ምናሌዎ አዲስ እቃ ያክሉ።")}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(handleCreateOrUpdate)}>
                  <ScrollArea className="h-[60vh] pr-4">
                    <div className="space-y-4 py-4">
                      <Tabs defaultValue="basic" className="w-full">
                        <TabsList className="grid w-full grid-cols-3 bg-[#932b9e] border border-[#662b9e]">
                          <TabsTrigger value="basic" className="flex items-center gap-1 text-white data-[state=active]:bg-[#662b9e] data-[state=active]:text-white">
                            <Menu className="h-4 w-4" />
                            Basic Info
                          </TabsTrigger>
                          <TabsTrigger value="stock" className="flex items-center gap-1 text-white data-[state=active]:bg-[#662b9e] data-[state=active]:text-white">
                            <Tag className="h-4 w-4" />
                            Stock
                          </TabsTrigger>
                          <TabsTrigger value="nutrition" className="flex items-center gap-1 text-white data-[state=active]:bg-[#662b9e] data-[state=active]:text-white">
                            <Coffee className="h-4 w-4" />
                            Nutrition
                          </TabsTrigger>
                        </TabsList>
                        <TabsContent value="basic">
                          <div className="space-y-4 pt-3">
                            <div className="grid gap-2">
                              <Label htmlFor="name" className="text-white">
                                {L("Item Name", "የእቃ ስም")}
                              </Label>
                              <Input id="name" {...register("name")} placeholder="e.g., Spicy Chicken Burger" className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white" />
                              {errors.name && <p className="text-red-400 text-sm">{errors.name.message}</p>}
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="category" className="text-white">
                                {L("Category", "ምድብ")}
                              </Label>
                              <Controller
                                name="categoryId"
                                control={control}
                                render={({ field }) => (
                                  <Select onValueChange={field.onChange} value={field.value || undefined}>
                                      <SelectTrigger id="category" className="bg-[#662b9e] border-[#932b9e] text-white">
                                      <SelectValue placeholder={L("Select Category", "ምድብ ይምረጡ")} />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                                      {categories.map((category) => (
                                        <SelectItem key={category._id} value={category._id} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                                          {category.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                              {errors.categoryId && <p className="text-red-400 text-sm">{errors.categoryId.message}</p>}
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="description" className="text-white">
                                {L("Description", "መግለጫ")}
                              </Label>
                              <Textarea 
                                id="description" 
                                {...register("description")} 
                                placeholder={L(
                                  "Describe the item, its ingredients, flavors, etc.",
                                  "ስለእቃው፣ እቃዎቹ፣ ጣዕሙ እና ሌሎች ይግለጹ።",
                                )} 
                                className="min-h-[100px] bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white" 
                              />
                              {errors.description && <p className="text-red-400 text-sm">{errors.description.message}</p>}
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label htmlFor="price" className="text-white">
                                  {L("Price (ETB)", "ዋጋ (ብር)")}
                                </Label>
                                <Input
                                  id="price"
                                  {...register("price", { valueAsNumber: true })}
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                />
                                {errors.price && <p className="text-red-400 text-sm">{errors.price.message}</p>}
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="prepTime" className="text-white">
                                  {L("Preparation Time (min)", "የማዘጋጀት ጊዜ (ደቂቃ)")}
                                </Label>
                                <Input
                                  id="prepTime"
                                  {...register("preparationTime", { valueAsNumber: true })}
                                  type="number"
                                  placeholder="10"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                />
                                {errors.preparationTime && (
                                  <p className="text-red-400 text-sm">{errors.preparationTime.message}</p>
                                )}
                              </div>
                            </div>
                            <div className="grid gap-2">
                              <Label className="text-white">
                                {L("Item Image", "የእቃ ምስል")}
                              </Label>
                              <div className="grid gap-4 items-center">
                                <div className="flex items-center space-x-2">
                                  <div className="relative border rounded-md border-[#932b9e] w-full">
                                    <Input 
                                      id="imageUpload" 
                                      type="file" 
                                      accept="image/*" 
                                      onChange={handleImageUpload} 
                                      className="p-2 bg-[#662b9e] border-[#932b9e] text-white" 
                                    />
                                  </div>
                                </div>
                                {watchedImage && (
                                  <div className="flex items-center justify-start">
                                    <div className="border rounded-md overflow-hidden w-1/3 aspect-square relative">
                                      <img
                                        src={watchedImage}
                                        alt="Item Preview"
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 pt-2">
                              <div className="flex items-center space-x-2">
                                <Controller
                                  name="isActive"
                                  control={control}
                                  render={({ field }) => (
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="isActive"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                      />
                                      <Label htmlFor="isActive" className="cursor-pointer text-white">
                                        {L("Active Item", "ንቁ እቃ")}
                                      </Label>
                                    </div>
                                  )}
                                />
                              </div>
                              <div className="flex items-center space-x-2">
                                <Controller
                                  name="isFeatured"
                                  control={control}
                                  render={({ field }) => (
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="isFeatured"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                      />
                                      <Label htmlFor="isFeatured" className="cursor-pointer text-white">
                                        {L("Featured Item", "ልዩ እቃ")}
                                      </Label>
                                    </div>
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                        </TabsContent>
                        <TabsContent value="stock">
                          <div className="space-y-4 pt-3">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="text-sm font-medium text-white">Required Stock Items</h3>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => append({ stockId: "", quantity: 0 })}
                                className="text-xs h-8 bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e]"
                              >
                                <Plus className="mr-1 h-3 w-3" /> Add Ingredient
                              </Button>
                            </div>
                            {fields.length === 0 && (
                              <div className="text-center py-4 bg-[#662b9e] rounded-md border border-[#932b9e]">
                                <p className="text-white/80 text-sm">No ingredients added yet</p>
                                <p className="text-white/60 text-xs mt-1">Click the button above to add ingredients</p>
                              </div>
                            )}
                            {fields.map((field, index) => (
                              <div key={field.id} className="flex items-center space-x-2 bg-[#662b9e] p-3 rounded-md border border-[#932b9e]">
                                <div className="flex-1">
                                  <Label htmlFor={`stock-${index}`} className="text-xs mb-1 block text-white">Ingredient</Label>
                                  <Controller
                                    name={`requiredStock.${index}.stockId`}
                                    control={control}
                                    render={({ field }) => (
                                      <Select onValueChange={field.onChange} value={field.value || undefined}>
                                        <SelectTrigger id={`stock-${index}`} className="w-full bg-[#662b9e] border-[#932b9e] text-white">
                                          <SelectValue placeholder="Select Ingredient" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                                          {stocks.map((stock) => (
                                            <SelectItem key={stock._id} value={stock._id} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                                              {stock.name}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  />
                                </div>
                                <div className="w-1/4">
                                  <Label htmlFor={`quantity-${index}`} className="text-xs mb-1 block text-white">Qty</Label>
                                  <Input
                                    id={`quantity-${index}`}
                                    {...register(`requiredStock.${index}.quantity` as const, { valueAsNumber: true })}
                                    type="number"
                                    placeholder="0"
                                    className="w-full bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                  />
                                </div>
                                <div className="flex items-end pb-1">
                                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-[#932b9e]">
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                        <TabsContent value="nutrition">
                          <div className="space-y-4 pt-3">
                            <h3 className="text-sm font-medium text-white">Nutritional Information</h3>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label htmlFor="calories" className="text-white">Calories</Label>
                                <Input
                                  id="calories"
                                  {...register("nutritionalInfo.calories", { valueAsNumber: true })}
                                  type="number"
                                  placeholder="0"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                />
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="protein" className="text-white">Protein (g)</Label>
                                <Input
                                  id="protein"
                                  {...register("nutritionalInfo.protein", { valueAsNumber: true })}
                                  type="number"
                                  placeholder="0"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                />
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="carbs" className="text-white">Carbohydrates (g)</Label>
                                <Input
                                  id="carbs"
                                  {...register("nutritionalInfo.carbohydrates", { valueAsNumber: true })}
                                  type="number"
                                  placeholder="0"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                                />
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="fat" className="text-white">Fat (g)</Label>
                                <Input
                                  id="fat"
                                  {...register("nutritionalInfo.fat", { valueAsNumber: true })}
                                  type="number"
                                  placeholder="0"
                                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white/70"
                                />
                              </div>
                            </div>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  </ScrollArea>
                  <DialogFooter className="pt-2">
                    <Button type="submit" className="bg-[#932b9e] hover:bg-[#662b9e] text-white border-2 border-[#662b9e]" disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                      {selectedItem ? "Update Item" : "Create Item"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {currentItems.length > 0 ? (
          currentItems.map((item) => (
            <Card key={item._id} className="overflow-hidden hover:shadow-lg transition-shadow duration-300 group bg-[#932b9e] border-2 border-[#662b9e]">
              <div className="relative">
                <CardHeader className="p-0">
                  <img 
                    src={item.imageUrl || "/placeholder.svg"} 
                    alt={item.name} 
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105" 
                  />
                </CardHeader>
                {item.isFeatured && (
                  <div className="absolute top-2 right-2 bg-yellow-400 text-white p-1.5 rounded-full">
                    <Star className="h-4 w-4" />
                  </div>
                )}
                <Badge 
                  variant={item.isActive ? "default" : "secondary"} 
                  className="absolute top-2 left-2"
                >
                  {item.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <CardContent className="p-4">
                <CardTitle className="text-lg font-semibold mb-2 line-clamp-1 text-white">
                  {item.name}
                </CardTitle>
                <p className="text-sm text-white/80 mb-3 line-clamp-2 h-10">
                  {item.description}
                </p>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center text-sm font-medium text-white">
                      <Tag className="mr-1.5 text-green-400" size={14} />
                      {item.price.toFixed(2)} ETB
                    </span>
                    <span className="flex items-center text-sm text-white/80">
                      <Clock className="mr-1.5 text-orange-400" size={14} />
                      {item.preparationTime} min
                    </span>
                  </div>
                  <div className="flex items-center text-xs text-white/80 pt-1">
                    <Coffee className="mr-1.5 text-indigo-400" size={14} />
                    {categories.find((c) => c._id === item.categoryId)?.name || "Uncategorized"}
                  </div>
                </div>
              </CardContent>
              <Separator className="bg-[#662b9e]" />
              <CardFooter className="flex justify-between p-3 bg-[#932b9e]">
                <Button variant="ghost" size="sm" onClick={() => handleViewDetails(item)} className="flex-1 mr-1 text-white hover:bg-[#662b9e]">
                  <Eye className="mr-1.5" size={15} />
                  View
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleEdit(item)} className="flex-1 mr-1 text-white hover:bg-[#662b9e]">
                  <Edit className="mr-1.5" size={15} />
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(item._id!)} className="flex-1 text-red-400 hover:text-red-300 hover:bg-[#662b9e]">
                  <Trash2 className="mr-1.5" size={15} />
                  Delete
                </Button>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center p-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <Menu className="h-12 w-12 text-white/70 mb-4" />
            <h3 className="text-lg font-medium text-white">No items found</h3>
            <p className="text-sm text-white/80 mt-1">Try adjusting your search or filter criteria</p>
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-center">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <Button
                variant="outline"
                size="icon"
                onClick={() => currentPage > 1 && paginate(currentPage - 1)}
                disabled={currentPage === 1}
                className="h-9 w-9"
              >
                <PaginationPrevious className="h-4 w-4" />
              </Button>
            </PaginationItem>
            {Array.from({ length: Math.ceil(filteredItems.length / itemsPerPage) }).map((_, index) => (
              <PaginationItem key={index}>
                <PaginationLink onClick={() => paginate(index + 1)} isActive={currentPage === index + 1}>
                  {index + 1}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <Button
                variant="outline"
                size="icon"
                onClick={() => currentPage < Math.ceil(filteredItems.length / itemsPerPage) && paginate(currentPage + 1)}
                disabled={currentPage === Math.ceil(filteredItems.length / itemsPerPage)}
                className="h-9 w-9"
              >
                <PaginationNext className="h-4 w-4" />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      <Dialog open={isViewDetailsOpen} onOpenChange={setIsViewDetailsOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] bg-[#662b9e] border-2 border-[#932b9e] text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl text-white">Item Details</DialogTitle>
            <DialogDescription className="text-white/80">
              Detailed information about the selected menu item
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <ScrollArea className="max-h-[70vh] pr-4">
              <div className="space-y-6">
                <div className="relative">
                  <img
                    src={selectedItem.imageUrl || "/placeholder.svg"}
                    alt={selectedItem.name}
                    className="w-full h-52 object-cover rounded-lg"
                  />
                  {selectedItem.isFeatured && (
                    <Badge className="absolute top-2 right-2 bg-yellow-400 text-white border-none">
                      <Star className="mr-1 h-3 w-3" /> Featured
                    </Badge>
                  )}
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-white">{selectedItem.name}</h2>
                    <Badge variant={selectedItem.isActive ? "default" : "secondary"} className="ml-2">
                      {selectedItem.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-white/80 text-sm">
                    {categories.find((c) => c._id === selectedItem.categoryId)?.name}
                  </p>
                </div>
                
                <Separator className="bg-[#932b9e]" />
                
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-white">Description</h3>
                  <p className="text-white/90 bg-[#932b9e] p-3 rounded-lg">{selectedItem.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center text-white">
                        <Tag className="mr-2 h-4 w-4" />
                        Price
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-white">{selectedItem.price.toFixed(2)} <span className="text-sm font-normal">ETB</span></p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center text-white">
                        <Clock className="mr-2 h-4 w-4" />
                        Preparation Time
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-white">{selectedItem.preparationTime} <span className="text-sm font-normal">minutes</span></p>
                    </CardContent>
                  </Card>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-white">Nutritional Information</h3>
                  <div className="grid grid-cols-4 gap-3">
                    <Card className="text-center p-3 bg-[#932b9e] border-2 border-[#662b9e]">
                      <p className="text-lg font-bold text-white">{selectedItem.nutritionalInfo.calories}</p>
                      <p className="text-xs text-white/80">Calories</p>
                    </Card>
                    <Card className="text-center p-3 bg-[#932b9e] border-2 border-[#662b9e]">
                      <p className="text-lg font-bold text-white">{selectedItem.nutritionalInfo.protein}g</p>
                      <p className="text-xs text-white/80">Protein</p>
                    </Card>
                    <Card className="text-center p-3 bg-[#932b9e] border-2 border-[#662b9e]">
                      <p className="text-lg font-bold text-white">{selectedItem.nutritionalInfo.carbohydrates}g</p>
                      <p className="text-xs text-white/80">Carbs</p>
                    </Card>
                    <Card className="text-center p-3 bg-[#932b9e] border-2 border-[#662b9e]">
                      <p className="text-lg font-bold text-white">{selectedItem.nutritionalInfo.fat}g</p>
                      <p className="text-xs text-white/80">Fat</p>
                    </Card>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-white">Required Stock</h3>
                  {selectedItem.requiredStock.length > 0 ? (
                    <div className="bg-[#932b9e] rounded-lg p-3 border-2 border-[#662b9e]">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[#662b9e]">
                            <th className="text-left pb-2 text-white">Ingredient</th>
                            <th className="text-right pb-2 text-white">Quantity</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedItem.requiredStock.map((stock, index) => (
                            <tr key={index} className="border-b border-[#662b9e] last:border-0">
                              <td className="py-2 text-white">{stocks.find((s) => s._id === stock.stockId)?.name || "Unknown"}</td>
                              <td className="text-right py-2 text-white">{stock.quantity}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-white/80 italic">No stock requirements defined</p>
                  )}
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the menu item
              and remove it from all orders and inventory records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
