"use client"

import { useState, useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
import { toast } from "react-hot-toast"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarIcon,
  Edit2,
  Filter,
  LayoutGrid,
  LayoutList,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { useLocale } from "@/lib/locale-context"

// Types
interface Cost {
  _id: string
  title: string
  description: string
  amount: number
  category: string
  date: string
  tags: string[]
  recurring: boolean
  frequency: string
  notes: string
  priority: "Low" | "Medium" | "High"
  status: "Paid" | "Pending"
}

type CostFormData = Omit<Cost, "_id" | "date" | "tags"> & {
  date: Date
  tags: string
}

type SortConfig = {
  key: keyof Cost
  direction: "asc" | "desc"
}

// API Response Types
interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
}

// Zod schema for form validation
const costSchema = z.object({
  title: z.string().min(2, { message: "Title must be at least 2 characters." }),
  description: z.string().min(5, { message: "Description must be at least 5 characters." }),
  amount: z.number().positive({ message: "Amount must be positive." }),
  category: z.string().min(1, { message: "Category is required." }),
  date: z.date(),
  tags: z.string().transform((val) => val.split(",").map((tag) => tag.trim())),
  recurring: z.boolean().default(false),
  frequency: z.string().default("Monthly"),
  notes: z.string(),
  priority: z.enum(["Low", "Medium", "High"]),
  status: z.enum(["Paid", "Pending"]).default("Paid"),
})

// API Functions
const API_BASE_URL = "/api/expense"

const api = {
  async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    }

    console.log(`API ${options.method || "GET"} Request to: ${endpoint}`)
    if (options.body) {
      console.log("Request Payload:", JSON.parse(options.body as string))
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })

    const data = await response.json()
    console.log("API Response:", data)

    if (!response.ok) {
      throw new Error(data.message || "API request failed")
    }

    return data
  },

  getCosts: () => api.request<Cost[]>("/"),

  addCost: (cost: Omit<Cost, "_id">) =>
    api.request<Cost>("/", {
      method: "POST",
      body: JSON.stringify(cost),
    }),

  updateCost: (id: string, cost: Omit<Cost, "_id">) =>
    api.request<Cost>(`/${id}`, {
      method: "PUT",
      body: JSON.stringify(cost),
    }),

  deleteCost: (id: string) =>
    api.request<void>(`/${id}`, {
      method: "DELETE",
    }),
}

// CostForm Component
const CostForm = ({
  defaultValues,
  onSubmit,
  mode = "create",
  onClose,
}: {
  defaultValues?: Partial<CostFormData>
  onSubmit: (data: CostFormData) => Promise<void>
  mode?: "create" | "edit"
  onClose: () => void
}) => {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const form = useForm<CostFormData>({
    resolver: zodResolver(costSchema),
    defaultValues: {
      title: "",
      description: "",
      amount: 0,
      category: "",
      date: new Date(),
      tags: "",
      recurring: false,
      frequency: "Monthly",
      notes: "",
      priority: "Medium",
      status: "Paid",
      ...defaultValues,
    },
  })

  const handleSubmit = async (data: CostFormData) => {
    await onSubmit(data)
    onClose()
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-4 max-h-[80vh] overflow-y-auto pr-4"
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white">{L("Title", "ርዕስ")}</FormLabel>
              <FormControl>
                <Input
                  placeholder={L("Enter cost title", "የወጪ ርዕስ ያስገቡ")}
                  {...field}
                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white">{L("Description", "መግለጫ")}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={L("Enter cost description", "የወጪውን መግለጫ ያስገቡ")}
                  {...field}
                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">{L("Amount", "መጠን")}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder={L("Enter amount", "መጠኑን ያስገቡ")}
                    {...field}
                    value={field.value === 0 || isNaN(field.value) ? "" : field.value}
                    onChange={(e) => {
                      if (e.target.value === "") {
                        field.onChange(0)
                        return
                      }
                      const value = Number.parseFloat(e.target.value)
                      field.onChange(isNaN(value) ? 0 : value)
                    }}
                    className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">{L("Category", "ምድብ")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
                      <SelectValue placeholder={L("Select a category", "ምድብ ይምረጡ")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                    {/* Restaurant-Related Categories */}
                    <SelectItem
                      value="Food and Beverage Supplies"
                      className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]"
                    >
                      {L("Food and Beverage Supplies", "የምግብና መጠጥ እቃዎች")}
                    </SelectItem>
                    <SelectItem value="Kitchen Equipment Maintenance">
                      {L("Kitchen Equipment Maintenance", "የምግብ ቤት መሳሪያዎች ጥገና")}
                    </SelectItem>
                    <SelectItem value="Dining Area Furniture and Fixtures">
                      {L(
                        "Dining Area Furniture and Fixtures",
                        "የመመገቢያ ክፍል ቁሳቁሶችና መሳሪያዎች",
                      )}
                    </SelectItem>
                    <SelectItem value="Utility Costs">
                      {L("Utility Costs", "የኃይል፣ ውሃ እና አገልግሎት ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Chef and Kitchen Staff Salaries">
                      {L("Chef and Kitchen Staff Salaries", "የሼፍና የምግብ ቤት ሰራተኞች ደመወዝ")}
                    </SelectItem>
                    <SelectItem value="Service Staff Salaries">
                      {L("Service Staff Salaries", "የአገልግሎት ሰራተኞች ደመወዝ")}
                    </SelectItem>
                    <SelectItem value="Point-of-Sale System Maintenance">
                      {L("Point-of-Sale System Maintenance", "የPOS ስርዓት ጥገና")}
                    </SelectItem>
                    <SelectItem value="Packaging and Takeaway Supplies">
                      {L("Packaging and Takeaway Supplies", "የመያዣና የመውሰጃ እቃዎች")}
                    </SelectItem>
                    <SelectItem value="Health and Hygiene Supplies">
                      {L("Health and Hygiene Supplies", "የጤናና ንፅህና እቃዎች")}
                    </SelectItem>
                    <SelectItem value="Licensing and Permits">
                      {L("Licensing and Permits", "ፈቃዶችና ምስክር ወረቀቶች ወጪ")}
                    </SelectItem>
                    <SelectItem value="Waste Management">
                      {L("Waste Management", "የቆሻሻ አስተዳደር ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Menu Design and Printing">
                      {L("Menu Design and Printing", "የምናሌ ንድፍና ማተሚያ")}
                    </SelectItem>
                    <SelectItem value="Restaurant Décor and Renovation">
                      {L("Restaurant Décor and Renovation", "የሬስቶራንት ማስረዳትና እድሳት")}
                    </SelectItem>
                    <SelectItem value="Pest Control Services">
                      {L("Pest Control Services", "የተባይ አጥፊ አገልግሎቶች")}
                    </SelectItem>
                    <SelectItem value="Delivery Partner Fees">
                      {L("Delivery Partner Fees", "የመላኪያ አገልግሎት ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Seasonal Decorations">
                      {L("Seasonal Decorations", "የወቅታዊ ማስረዳት ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Restaurant Management Software">
                      {L("Restaurant Management Software", "የሬስቶራንት አስተዳደር ሶፍትዌር")}
                    </SelectItem>
                    <SelectItem value="Special Events and Promotions">
                      {L("Special Events and Promotions", "የልዩ ተስፋማ ፕሮግራሞችና ፕሮሞሽኖች")}
                    </SelectItem>
                    <SelectItem value="Uniforms and Laundry">
                      {L("Uniforms and Laundry", "መደበኛ ልብስና ማጠቢያ ወጪ")}
                    </SelectItem>
                    <SelectItem value="Tableware Replacement">
                      {L("Tableware Replacement", "የጠረጴዛ እቃዎች መተካት")}
                    </SelectItem>
                    <SelectItem value="Cooking Fuel">
                      {L("Cooking Fuel", "የማብሰያ ነዳጆች")}
                    </SelectItem>
                    <SelectItem value="Music and Entertainment">
                      {L("Music and Entertainment", "ሙዚቃና መዝናኛ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Outdoor Seating Maintenance">
                      {L("Outdoor Seating Maintenance", "የውጭ መቀመጫ ጥገና")}
                    </SelectItem>
                    <SelectItem value="Drive-Thru Maintenance">
                      {L("Drive-Thru Maintenance", "የDrive-Thru ጥገና")}
                    </SelectItem>
                    <SelectItem value="Customer Loyalty Programs">
                      {L("Customer Loyalty Programs", "የደንበኞች የታማኝነት ፕሮግራሞች")}
                    </SelectItem>
                    <SelectItem value="Employee Meals">
                      {L("Employee Meals", "የሰራተኞች ምግብ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Health and Safety Inspections">
                      {L("Health and Safety Inspections", "የጤናና ደህንነት ምርመራዎች")}
                    </SelectItem>
                    <SelectItem value="POS Hardware Upgrades">
                      {L("POS Hardware Upgrades", "የPOS ሃርድዌር ማሻሻያዎች")}
                    </SelectItem>
                    <SelectItem value="Alcohol License Fees">
                      {L("Alcohol License Fees", "የመጠጥ ፈቃድ ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Vendor Contract Fees">
                      {L("Vendor Contract Fees", "የአቅራቢ ውል ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Branded Merchandise">
                      {L("Branded Merchandise", "የመለያ ምርቶች ወጪ")}
                    </SelectItem>
                    <SelectItem value="Recipe Development Costs">
                      {L("Recipe Development Costs", "የምግብ አዘገጃጀት እድገት ወጪ")}
                    </SelectItem>
                    <SelectItem value="Catering Equipment">
                      {L("Catering Equipment", "የካቴሪንግ መሳሪያዎች")}
                    </SelectItem>
                    <SelectItem value="Private Dining Room Costs">
                      {L("Private Dining Room Costs", "የግል መመገቢያ ክፍል ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Beverage Dispenser Maintenance">
                      {L("Beverage Dispenser Maintenance", "የመጠጥ መመዝገቢያ ጥገና")}
                    </SelectItem>
                    <SelectItem value="Food Photography">
                      {L("Food Photography", "የምግብ ፎቶግራፊ ወጪ")}
                    </SelectItem>
                    <SelectItem value="Third-Party Delivery App Costs">
                      {L("Third-Party Delivery App Costs", "የውጭ የማመጫ መተግበሪያ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Wi-Fi for Customers">
                      {L("Wi-Fi for Customers", "ለደንበኞች Wi‑Fi ወጪ")}
                    </SelectItem>
                    <SelectItem value="Signage Installation and Maintenance">
                      {L("Signage Installation and Maintenance", "የምልክት መትከልና ጥገና")}
                    </SelectItem>
                    <SelectItem value="Food Waste Disposal Services">
                      {L("Food Waste Disposal Services", "የምግብ ቆሻሻ ማስወገጃ አገልግሎቶች")}
                    </SelectItem>
                    <SelectItem value="Glassware Replacement">
                      {L("Glassware Replacement", "የግላስ እቃዎች መተካት")}
                    </SelectItem>
                    <SelectItem value="Dishwasher Maintenance">
                      {L("Dishwasher Maintenance", "የሳሙና ማጠቢያ ማሽን ጥገና")}
                    </SelectItem>
                    <SelectItem value="Event Hosting Supplies">
                      {L("Event Hosting Supplies", "የፕሮግራም እቃዎች ወጪ")}
                    </SelectItem>
                    <SelectItem value="Kitchen Deep Cleaning">
                      {L("Kitchen Deep Cleaning", "የምግብ ቤት ጥልቅ ንጽህና")}
                    </SelectItem>

                    {/* General Categories */}
                    <SelectItem value="Rent and Lease">
                      {L("Rent and Lease", "ኪራይና ውል ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Insurance">
                      {L("Insurance", "ኢንሹራንስ ወጪ")}
                    </SelectItem>
                    <SelectItem value="Marketing and Advertising">
                      {L("Marketing and Advertising", "ማስታወቂያና ገቢ ማስገባት")}
                    </SelectItem>
                    <SelectItem value="Research and Development">
                      {L("Research and Development", "ምርምርና እድገት")}
                    </SelectItem>
                    <SelectItem value="Technology and Software Subscriptions">
                      {L("Technology and Software Subscriptions", "የቴክኖሎጂና ሶፍትዌር ምዝገባዎች")}
                    </SelectItem>
                    <SelectItem value="Employee Training and Development">
                      {L("Employee Training and Development", "የሰራተኞች ስልጠናና እድገት")}
                    </SelectItem>
                    <SelectItem value="Office Supplies">
                      {L("Office Supplies", "የቢሮ እቃዎች")}
                    </SelectItem>
                    <SelectItem value="Professional Services">
                      {L("Professional Services", "የባለሙያ አገልግሎቶች")}
                    </SelectItem>
                    <SelectItem value="Transportation and Logistics">
                      {L("Transportation and Logistics", "መጓጓዣና ሎጂስቲክስ")}
                    </SelectItem>
                    <SelectItem value="Telecommunication and Internet">
                      {L("Telecommunication and Internet", "ቴሌኮምና ኢንተርኔት")}
                    </SelectItem>
                    <SelectItem value="Taxes and Regulatory Compliance">
                      {L("Taxes and Regulatory Compliance", "ግብርና የሕግ መፈፀሚያ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Depreciation Costs">
                      {L("Depreciation Costs", "የንብረት መቀነስ ወጪ")}
                    </SelectItem>
                    <SelectItem value="Security Services">
                      {L("Security Services", "የደህንነት አገልግሎቶች")}
                    </SelectItem>
                    <SelectItem value="Miscellaneous Operational Expenses">
                      {L("Miscellaneous Operational Expenses", "የተለያዩ ኦፕሬሽን ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Employee Benefits">
                      {L("Employee Benefits", "የሰራተኞች መብቶችና ጥቅሞች")}
                    </SelectItem>
                    <SelectItem value="Bank Fees and Charges">
                      {L("Bank Fees and Charges", "የባንክ ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Corporate Social Responsibility">
                      {L("Corporate Social Responsibility", "የኩባንያ ማህበራዊ ተግባር")}
                    </SelectItem>
                    <SelectItem value="Printing and Stationery">
                      {L("Printing and Stationery", "ማተሚያና የመፅሀፍ ቁሳቁስ")}
                    </SelectItem>
                    <SelectItem value="Travel and Accommodation">
                      {L("Travel and Accommodation", "ጉዞና መኖሪያ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Subscription Fees">
                      {L("Subscription Fees", "የመመዝገቢያ ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Office Furniture and Fixtures">
                      {L("Office Furniture and Fixtures", "የቢሮ ቁሳቁሶችና መሳሪያዎች")}
                    </SelectItem>
                    <SelectItem value="Recruitment Costs">
                      {L("Recruitment Costs", "የሰራተኛ መቅጠር ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Warehouse and Storage">
                      {L("Warehouse and Storage", "ግቢና መጠሪያ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Vehicle Maintenance">
                      {L("Vehicle Maintenance", "የተሽከርካሪ ጥገና")}
                    </SelectItem>
                    <SelectItem value="Cleaning Services">
                      {L("Cleaning Services", "የንጽህና አገልግሎቶች")}
                    </SelectItem>
                    <SelectItem value="Disaster Recovery and Contingency">
                      {L("Disaster Recovery and Contingency", "የአደጋ መመለሻና ድንገተኛ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Public Relations">
                      {L("Public Relations", "የህዝብ ግንኙነት")}
                    </SelectItem>
                    <SelectItem value="Legal Fees">
                      {L("Legal Fees", "የሕግ አገልግሎት ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Investor Relations">
                      {L("Investor Relations", "ከኢንቨስተሮች ጋር ግንኙነት")}
                    </SelectItem>
                    <SelectItem value="Business Licenses and Registrations">
                      {L("Business Licenses and Registrations", "የንግድ ፈቃድና ምዝገባዎች")}
                    </SelectItem>
                    <SelectItem value="Employee Relocation Costs">
                      {L("Employee Relocation Costs", "የሰራተኛ መቀየር ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Customer Feedback Surveys">
                      {L("Customer Feedback Surveys", "የደንበኞች አስተያየት ዳሰሳዎች")}
                    </SelectItem>
                    <SelectItem value="Conference and Event Fees">
                      {L("Conference and Event Fees", "የጉባኤና ፕሮግራም ክፍያዎች")}
                    </SelectItem>
                    <SelectItem value="Social Media Management">
                      {L("Social Media Management", "የማህበራዊ ሚዲያ አስተዳደር")}
                    </SelectItem>
                    <SelectItem value="IT Support and Maintenance">
                      {L("IT Support and Maintenance", "የመረጃ ቴክኖሎጂ ድጋፍና ጥገና")}
                    </SelectItem>
                    <SelectItem value="Cloud Storage Costs">
                      {L("Cloud Storage Costs", "የክላውድ ማከማቻ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Software Development">
                      {L("Software Development", "የሶፍትዌር ልማት")}
                    </SelectItem>
                    <SelectItem value="Market Research">
                      {L("Market Research", "የገበያ ምርምር")}
                    </SelectItem>
                    <SelectItem value="Competitor Analysis">
                      {L("Competitor Analysis", "የተወዳዳሪ ትንተና")}
                    </SelectItem>
                    <SelectItem value="Employee Onboarding Costs">
                      {L("Employee Onboarding Costs", "የአዲስ ሰራተኞች መግቢያ ወጪ")}
                    </SelectItem>
                    <SelectItem value="Training Materials">
                      {L("Training Materials", "የስልጠና ቁሳቁሶች")}
                    </SelectItem>
                    <SelectItem value="Equipment Rentals">
                      {L("Equipment Rentals", "የመሳሪያ ኪራይ")}
                    </SelectItem>
                    <SelectItem value="Workplace Safety Equipment">
                      {L("Workplace Safety Equipment", "የየስራ ቦታ ደህንነት መሳሪያዎች")}
                    </SelectItem>
                    <SelectItem value="HR Tools and Resources">
                      {L("HR Tools and Resources", "የሰው ኃይል መሳሪያዎችና ምንጮች")}
                    </SelectItem>
                    <SelectItem value="Volunteer and Community Initiatives">
                      {L("Volunteer and Community Initiatives", "የበጎ ፈቃደኝነትና ማህበራዊ ፕሮግራሞች")}
                    </SelectItem>
                    <SelectItem value="Environmental Compliance Costs">
                      {L("Environmental Compliance Costs", "ከአካባቢ ህጎች ጋር የተያያዙ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Utility Backup Systems">
                      {L("Utility Backup Systems", "የኃይልና አገልግሎት ተካፋይ ስርዓቶች")}
                    </SelectItem>
                    <SelectItem value="Outsourcing Costs">
                      {L("Outsourcing Costs", "የውጭ አገልግሎት ግብዣ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Custom Branding Materials">
                      {L("Custom Branding Materials", "የተለየ የመለያ ቁሳቁስ")}
                    </SelectItem>
                    <SelectItem value="Board Meeting Expenses">
                      {L("Board Meeting Expenses", "የማስተባባሪያ ቦርድ ስብሰባ ወጪዎች")}
                    </SelectItem>
                    <SelectItem value="Charitable Donations">
                      {L("Charitable Donations", "የበጎ አድራጎት ድጋፍ")}
                    </SelectItem>
                    <SelectItem value="Custom Website Maintenance">
                      {L("Custom Website Maintenance", "የተለየ ድር ጣቢያ ጥገና")}
                    </SelectItem>
                    <SelectItem
                      value="Others"
                      className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]"
                    >
                      {L("Others", "ሌሎች")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="text-white">{L("Date", "ቀን")}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal bg-[#662b9e] border-[#932b9e] text-white",
                          !field.value && "text-white/70",
                        )}
                      >
                        {field.value ? format(field.value, "PPP") : <span>{L("Pick a date", "ቀን ይምረጡ")}</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-[#932b9e] border-[#662b9e] text-white" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="priority"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">{L("Priority", "ቅድሚያ")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
                      <SelectValue placeholder={L("Select priority", "ቅድሚያ ይምረጡ")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                    <SelectItem value="Low" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Low", "ዝቅተኛ")}
                    </SelectItem>
                    <SelectItem value="Medium" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Medium", "መካከለኛ")}
                    </SelectItem>
                    <SelectItem value="High" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("High", "ከፍተኛ")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white">{L("Tags", "መለያዎች")}</FormLabel>
              <FormControl>
                <Input
                  placeholder={L("Enter tags, separated by commas", "በኮማ የተለዩ መለያዎችን ያስገቡ")}
                  {...field}
                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white/70"
                />
              </FormControl>
              <FormDescription className="text-white/70">
                {L(
                  'Enter tags separated by commas (e.g., "office, rent, monthly")',
                  'መለያዎችን በኮማ በመለያየት ያስገቡ (ለምሳሌ፡ "ቢሮ፣ ኪራይ፣ ወርሃዊ")',
                )}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="recurring"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-white">{L("Recurring Cost", "የሚደጋገም ወጪ")}</FormLabel>
                  <FormDescription className="text-white/70">
                    {L("This cost repeats on a regular basis", "ይህ ወጪ በተደጋጋሚ ይከፈላል።")}
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">{L("Frequency", "የመደጋገም ድግግሞሽ")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
                      <SelectValue placeholder={L("Select frequency", "የመደጋገም ድግግሞሽ ይምረጡ")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                    <SelectItem value="Daily" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Daily", "በየቀኑ")}
                    </SelectItem>
                    <SelectItem value="Weekly" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Weekly", "በየሳምንቱ")}
                    </SelectItem>
                    <SelectItem value="Monthly" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Monthly", "በየወሩ")}
                    </SelectItem>
                    <SelectItem value="Yearly" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                      {L("Yearly", "በየአመቱ")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white">{L("Notes", "ማስታወሻዎች")}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={L("Additional notes", "ተጨማሪ ማስታወሻዎች")}
                  {...field}
                  className="bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white/70"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white">{L("Status", "ሁኔታ")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                    <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
                      <SelectValue placeholder={L("Select status", "ሁኔታ ይምረጡ")} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                  <SelectItem value="Paid" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                    {L("Paid", "ተከፍሏል")}
                  </SelectItem>
                  <SelectItem value="Pending" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                    {L("Pending", "በመጠባበቅ ላይ")}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full">
          {mode === "create" ? L("Add Cost", "አዲስ ወጪ ይጨምሩ") : L("Update Cost", "ወጪን ያዘምኑ")}
        </Button>
      </form>
    </Form>
  )
}

// CostCard Component
const CostCard = ({
  cost,
  onUpdate,
  onDelete,
}: {
  cost: Cost
  onUpdate: (id: string, data: CostFormData) => void
  onDelete: (id: string) => void
}) => {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle>{cost.title}</CardTitle>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <Dialog>
                <DialogTrigger asChild>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                    <Edit2 className="mr-2 h-4 w-4" /> {L("Edit", "ያርትዑ")}
                  </DropdownMenuItem>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{L("Edit Cost", "ወጪን ያርትዑ")}</DialogTitle>
                    <DialogDescription>
                      {L("Make changes to this cost", "ለዚህ ወጪ ለውጦችን ያድርጉ።")}
                    </DialogDescription>
                  </DialogHeader>
                  <CostForm
                    mode="edit"
                    defaultValues={{
                      ...cost,
                      date: new Date(cost.date),
                      tags: cost.tags.join(", "),
                    }}
                    onSubmit={async (data) => onUpdate(cost._id, data)}
                    onClose={() => {}}
                  />
                </DialogContent>
              </Dialog>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> {L("Delete", "ሰርዝ")}
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{L("Are you sure?", "እርግጠኛ ዎት ነዎት?")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {L(
                        "This action cannot be undone. This will permanently delete the cost and remove it from our servers.",
                        "ይህ እርምጃ አይቀለበስም። ወጪው በእርግጥ ተሰርዞ ከስርዓቱ ይወገዳል።",
                      )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{L("Cancel", "ተወው")}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete(cost._id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {L("Delete", "ሰርዝ")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Amount</p>
            <p className="text-2xl font-bold">ETB-{cost.amount.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Category</p>
            <Badge variant="secondary">{cost.category}</Badge>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Date</p>
            <p>{format(new Date(cost.date), "PP")}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Status</p>
            <Badge variant={cost.status === "Paid" ? "default" : cost.status === "Pending" ? "secondary" : "outline"}>
              {cost.status.charAt(0).toUpperCase() + cost.status.slice(1)}
            </Badge>
          </div>
        </div>
        <div className="mt-4">
          <p className="text-sm text-muted-foreground mb-2">Tags</p>
          <div className="flex flex-wrap gap-2">
            {cost.tags.map((tag, index) => (
              <Badge key={index} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
        {cost.recurring && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-2">Frequency</p>
            <Badge variant="secondary">{cost.frequency}</Badge>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// CostTable Component
const CostTable = ({
  costs,
  sortConfig,
  onSort,
  onUpdate,
  onDelete,
}: {
  costs: Cost[]
  sortConfig: SortConfig
  onSort: (key: keyof Cost) => void
  onUpdate: (id: string, data: CostFormData) => void
  onDelete: (id: string) => void
}) => {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  return (
    <div className="relative overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead onClick={() => onSort("title")} className="cursor-pointer">
              {L("Title", "ርዕስ")}{" "}
              {sortConfig.key === "title" &&
                (sortConfig.direction === "asc" ? (
                  <ArrowUpIcon className="ml-1 inline h-4 w-4" />
                ) : (
                  <ArrowDownIcon className="ml-1 inline h-4 w-4" />
                ))}
            </TableHead>
            <TableHead onClick={() => onSort("amount")} className="cursor-pointer">
              {L("Amount", "መጠን")}{" "}
              {sortConfig.key === "amount" &&
                (sortConfig.direction === "asc" ? (
                  <ArrowUpIcon className="ml-1 inline h-4 w-4" />
                ) : (
                  <ArrowDownIcon className="ml-1 inline h-4 w-4" />
                ))}
            </TableHead>
            <TableHead onClick={() => onSort("category")} className="cursor-pointer">
              {L("Category", "ምድብ")}{" "}
              {sortConfig.key === "category" &&
                (sortConfig.direction === "asc" ? (
                  <ArrowUpIcon className="ml-1 inline h-4 w-4" />
                ) : (
                  <ArrowDownIcon className="ml-1 inline h-4 w-4" />
                ))}
            </TableHead>
            <TableHead onClick={() => onSort("date")} className="cursor-pointer">
              {L("Date", "ቀን")}{" "}
              {sortConfig.key === "date" &&
                (sortConfig.direction === "asc" ? (
                  <ArrowUpIcon className="ml-1 inline h-4 w-4" />
                ) : (
                  <ArrowDownIcon className="ml-1 inline h-4 w-4" />
                ))}
            </TableHead>
            <TableHead onClick={() => onSort("status")} className="cursor-pointer">
              {L("Status", "ሁኔታ")}{" "}
              {sortConfig.key === "status" &&
                (sortConfig.direction === "asc" ? (
                  <ArrowUpIcon className="ml-1 inline h-4 w-4" />
                ) : (
                  <ArrowDownIcon className="ml-1 inline h-4 w-4" />
                ))}
            </TableHead>
            <TableHead className="w-[100px]">{L("Actions", "ተግባራት")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {costs.map((cost) => (
            <TableRow key={cost._id}>
              <TableCell>
                <div>
                  <p className="font-medium">{cost.title}</p>
                </div>
              </TableCell>
              <TableCell>
                <div className="font-medium">
                  ETB-{cost.amount.toFixed(2)}
                  {cost.recurring && (
                    <Badge variant="outline" className="ml-2">
                      {cost.frequency}
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{cost.category}</Badge>
              </TableCell>
              <TableCell>{format(new Date(cost.date), "PP")}</TableCell>
              <TableCell>
                <Badge
                  variant={cost.status === "Paid" ? "default" : cost.status === "Pending" ? "secondary" : "outline"}
                >
                  {cost.status.charAt(0).toUpperCase() + cost.status.slice(1)}
                </Badge>
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Actions</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <Dialog>
                      <DialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                          <Edit2 className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[650px] bg-[#662b9e] border-2 border-[#932b9e] p-6 rounded-lg shadow-lg z-50">
                        <DialogHeader>
                          <DialogTitle className="text-white">Edit Cost</DialogTitle>
                          <DialogDescription className="text-white/80">Make changes to this cost</DialogDescription>
                        </DialogHeader>
                        <CostForm
                          mode="edit"
                          defaultValues={{
                            ...cost,
                            date: new Date(cost.date),
                            tags: cost.tags.join(", "),
                          }}
                          onSubmit={async (data) => onUpdate(cost._id, data)}
                          onClose={() => {}}
                        />
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the cost and remove it from our
                            servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onDelete(cost._id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

// Main CostManagementPage Component
export default function CostManagementPage() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  const [costs, setCosts] = useState<Cost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<"table" | "grid">("table")
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<Cost["status"] | null>(null)
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: "date", direction: "desc" })
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  useEffect(() => {
    fetchCosts()
  }, [])

  const fetchCosts = async () => {
    console.log("Fetching costs...")
    setIsLoading(true)
    try {
      const response = await api.getCosts()
      if (response.success) {
        console.log("Costs fetched successfully:", response.data)
        setCosts(response.data || [])
      }
    } catch (error) {
      console.error("Error fetching costs:", error)
      setError(error instanceof Error ? error.message : "An unknown error occurred")
      toast.error(L("Failed to fetch costs. Please try again.", "ወጪዎችን ማመጣት አልተሳካም። እባክዎን እንደገና ይሞክሩ።"))
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddCost = async (formData: CostFormData) => {
    console.log("Adding cost:", formData)
    try {
      const costData = {
        ...formData,
        date: formData.date.toISOString(),
        tags: typeof formData.tags === "string" ? formData.tags.split(",").map((tag) => tag.trim()) : formData.tags,
      }

      const response = await api.addCost(costData)
      if (response.success) {
        console.log("Cost added successfully:", response.data)
        setCosts((prevCosts) => [...prevCosts, response.data!])
        toast.success(L("Cost added successfully!", "ወጪው በተሳካ ሁኔታ ተጨምሯል።"))
        setIsDialogOpen(false)
      }
    } catch (error) {
      console.error("Error adding cost:", error)
      toast.error(L("Failed to add cost. Please try again.", "ወጪን መጨመር አልተሳካም። እባክዎን እንደገና ይሞክሩ።"))
    }
  }

  const handleUpdateCost = async (id: string, formData: CostFormData) => {
    console.log("Updating cost:", id, formData)
    try {
      const costData = {
        ...formData,
        date: formData.date.toISOString(),
        tags: typeof formData.tags === "string" ? formData.tags.split(",").map((tag) => tag.trim()) : formData.tags,
      }

      const response = await api.updateCost(id, costData)
      if (response.success) {
        console.log("Cost updated successfully:", response.data)
        setCosts((prevCosts) => prevCosts.map((cost) => (cost._id === id ? response.data! : cost)))
        toast.success(L("Cost updated successfully!", "ወጪው በተሳካ ሁኔታ ተዘምኗል።"))
      }
    } catch (error) {
      console.error("Error updating cost:", error)
      toast.error(L("Failed to update cost. Please try again.", "ወጪን ማዘመን አልተሳካም። እባክዎን እንደገና ይሞክሩ።"))
    }
  }

  const handleDeleteCost = async (id: string) => {
    console.log("Deleting cost:", id)
    try {
      const response = await api.deleteCost(id)
      if (response.success) {
        console.log("Cost deleted successfully")
        setCosts((prevCosts) => prevCosts.filter((cost) => cost._id !== id))
        toast.success(L("Cost deleted successfully!", "ወጪው በተሳካ ሁኔታ ተሰርዟል።"))
      }
    } catch (error) {
      console.error("Error deleting cost:", error)
      toast.error(L("Failed to delete cost. Please try again.", "ወጪን መሰረዝ አልተሳካም። እባክዎን እንደገና ይሞክሩ።"))
    }
  }

  const handleSort = (key: keyof Cost) => {
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }))
  }
  const filteredAndSortedCosts = useMemo(() => {
    return [...costs]
      .filter(
        (cost) =>
          cost &&
          cost.title &&
          cost.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
          (!filterCategory || cost.category === filterCategory) &&
          (!filterStatus || cost.status === filterStatus),
      )
      .sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === "asc" ? -1 : 1
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === "asc" ? 1 : -1
        return 0
      })
  }, [costs, searchTerm, filterCategory, filterStatus, sortConfig])

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Card className="w-[400px]">
          <CardHeader>
            <CardTitle className="text-destructive">{L("Error", "ስህተት")}</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => window.location.reload()}>{L("Retry", "እንደገና ይሞክሩ")}</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto py-6">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-3xl font-bold">
            {L("Expenses Management", "የወጪ አስተዳደር")}
          </h1>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> {L("Add New Cost", "አዲስ ወጪ ይጨምሩ")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[650px] bg-[#662b9e] border-2 border-[#932b9e] p-6 rounded-lg shadow-lg z-50">
              <DialogHeader>
                <DialogTitle className="text-white">{L("Add New Cost", "አዲስ ወጪ ይጨምሩ")}</DialogTitle>
                <DialogDescription className="text-white/80">
                  {L("Fill in the details below to add a new cost.", "አዲስ ወጪ ለመጨመር ከታች ያሉትን ዝርዝሮች ይሙሉ።")}
                </DialogDescription>
              </DialogHeader>
              <CostForm onSubmit={handleAddCost} onClose={() => setIsDialogOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle>{L("Costs Overview", "የወጪዎች አጠቃላይ እይታ")}</CardTitle>
                <CardDescription>
                  {L("Manage and track all your costs in one place.", "የሁሉንም ወጪዎችዎን በአንድ ቦታ ያስተዳድሩና ይከታተሉ።")}
                </CardDescription>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={L("Search costs...", "ወጪዎችን ይፈልጉ...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-[200px]"
                  />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon">
                      <Filter className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-[200px]">
                    <DropdownMenuLabel>{L("Filter Costs", "ወጪዎችን ይጣሩ")}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setFilterCategory(null)}>
                      {L("All Categories", "ሁሉም ምድቦች")}
                    </DropdownMenuItem>
                    {[
                      "Operational",
                      "Marketing",
                      "Research and Development",
                      "Human Resources",
                      "Other",
                      "Food and Beverage Supplies",
                      "Kitchen Equipment Maintenance",
                      "Dining Area Furniture and Fixtures",
                      "Utility Costs",
                      "Chef and Kitchen Staff Salaries",
                      "Service Staff Salaries",
                      "Point-of-Sale System Maintenance",
                      "Packaging and Takeaway Supplies",
                      "Health and Hygiene Supplies",
                      "Licensing and Permits",
                      "Waste Management",
                      "Menu Design and Printing",
                      "Restaurant Décor and Renovation",
                      "Pest Control Services",
                      "Delivery Partner Fees",
                      "Seasonal Decorations",
                      "Restaurant Management Software",
                      "Special Events and Promotions",
                      "Uniforms and Laundry",
                      "Tableware Replacement",
                      "Cooking Fuel",
                      "Music and Entertainment",
                      "Outdoor Seating Maintenance",
                      "Drive-Thru Maintenance",
                      "Customer Loyalty Programs",
                      "Employee Meals",
                      "Health and Safety Inspections",
                      "POS Hardware Upgrades",
                      "Alcohol License Fees",
                      "Vendor Contract Fees",
                      "Branded Merchandise",
                      "Recipe Development Costs",
                      "Catering Equipment",
                      "Private Dining Room Costs",
                      "Beverage Dispenser Maintenance",
                      "Food Photography",
                      "Third-Party Delivery App Costs",
                      "Wi-Fi for Customers",
                      "Signage Installation and Maintenance",
                      "Food Waste Disposal Services",
                      "Glassware Replacement",
                      "Dishwasher Maintenance",
                      "Event Hosting Supplies",
                      "Kitchen Deep Cleaning",
                      "Rent and Lease",
                      "Insurance",
                      "Marketing and Advertising",
                      "Technology and Software Subscriptions",
                      "Employee Training and Development",
                      "Office Supplies",
                      "Professional Services",
                      "Transportation and Logistics",
                      "Telecommunication and Internet",
                      "Taxes and Regulatory Compliance",
                      "Depreciation Costs",
                      "Security Services",
                      "Miscellaneous Operational Expenses",
                      "Employee Benefits",
                      "Bank Fees and Charges",
                      "Corporate Social Responsibility",
                      "Printing and Stationery",
                      "Travel and Accommodation",
                      "Subscription Fees",
                      "Office Furniture and Fixtures",
                      "Recruitment Costs",
                      "Warehouse and Storage",
                      "Vehicle Maintenance",
                      "Cleaning Services",
                      "Disaster Recovery and Contingency",
                      "Public Relations",
                      "Legal Fees",
                      "Investor Relations",
                      "Business Licenses and Registrations",
                      "Employee Relocation Costs",
                      "Customer Feedback Surveys",
                      "Conference and Event Fees",
                      "Social Media Management",
                      "IT Support and Maintenance",
                      "Cloud Storage Costs",
                      "Software Development",
                      "Market Research",
                      "Competitor Analysis",
                      "Employee Onboarding Costs",
                      "Training Materials",
                      "Equipment Rentals",
                      "Workplace Safety Equipment",
                      "HR Tools and Resources",
                      "Volunteer and Community Initiatives",
                      "Environmental Compliance Costs",
                      "Utility Backup Systems",
                      "Outsourcing Costs",
                      "Custom Branding Materials",
                      "Board Meeting Expenses",
                      "Charitable Donations",
                      "Custom Website Maintenance",
                    ].map((category) => (
                      <DropdownMenuItem key={category} onClick={() => setFilterCategory(category)}>
                        {category}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setFilterStatus(null)}>
                      {L("All Statuses", "ሁሉም ሁኔታዎች")}
                    </DropdownMenuItem>
                    {["Paid", "Pending"].map((status) => (
                      <DropdownMenuItem key={status} onClick={() => setFilterStatus(status as Cost["status"])}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setViewMode(viewMode === "table" ? "grid" : "table")}
                >
                  {viewMode === "table" ? <LayoutGrid className="h-4 w-4" /> : <LayoutList className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, index) => (
                  <Skeleton key={index} className="h-20 w-full" />
                ))}
              </div>
            ) : filteredAndSortedCosts.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center">
                <p className="text-muted-foreground">{L("No costs found.", "ምንም ወጪ አልተገኘም።")}</p>
              </div>
            ) : viewMode === "table" ? (
              <CostTable
                costs={filteredAndSortedCosts}
                sortConfig={sortConfig}
                onSort={handleSort}
                onUpdate={handleUpdateCost}
                onDelete={handleDeleteCost}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAndSortedCosts.map((cost) => (
                  <CostCard key={cost._id} cost={cost} onUpdate={handleUpdateCost} onDelete={handleDeleteCost} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

