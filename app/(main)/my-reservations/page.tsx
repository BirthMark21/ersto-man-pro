"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"
import { Calendar, Clock, Users, MapPin, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { useLocale } from "@/lib/locale-context"

type ReservationStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED"

type Reservation = {
  _id: string
  tableId: string
  tableNumber: string
  customerName: string
  customerEmail: string
  customerPhone: string
  numberOfGuests: number
  reservationDate: string
  reservationTime: string
  status: ReservationStatus
  specialRequests?: string
  confirmationCode: string
  createdAt: string
}

type Table = {
  _id: string
  tableNumber: string
  name?: string
  capacity: number
  status: string
}

export default function CustomerReservationsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  const [tables, setTables] = useState<Table[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null)
  const [formData, setFormData] = useState({
    tableNumber: "",
    reservationDate: "",
    reservationTime: "",
    numberOfGuests: 1,
    specialRequests: "",
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
      return
    }
    if (session) {
      fetchTables()
      fetchReservations()
    }
  }, [session, status, router])

  const fetchTables = async () => {
    try {
      const response = await fetch("/api/table")
      const data = await response.json()
      if (data.success) {
        setTables(data.data.filter((table: Table) => table.status === "AVAILABLE"))
      }
    } catch (error) {
      toast.error(L("Failed to load tables", "ጠረጴዛዎችን ማመጣት አልተሳካም።"))
    }
  }

  const fetchReservations = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/reservation")
      const data = await response.json()
      if (data.success) {
        // Filter reservations for current user
        const userReservations = data.data.filter(
          (res: Reservation) => res.customerEmail === session?.user?.email
        )
        setReservations(userReservations)
      }
    } catch (error) {
      toast.error(L("Failed to load reservations", "ቦታ ማስያዞችን ማመጣት አልተሳካም።"))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          customerName: session?.user?.name || "",
          customerEmail: session?.user?.email || "",
          customerPhone: "",
        }),
      })

      const data = await response.json()
      if (data.success) {
        toast.success(L("Reservation created successfully!", "ቦታ ማስያዝ በተሳካ ሁኔታ ተፈጥሯል።"))
        setIsDialogOpen(false)
        setFormData({
          tableNumber: "",
          reservationDate: "",
          reservationTime: "",
          numberOfGuests: 1,
          specialRequests: "",
        })
        fetchReservations()
      } else {
        toast.error(data.message || L("Failed to create reservation", "ቦታ ማስያዝ መፍጠር አልተሳካም።"))
      }
    } catch (error) {
      toast.error(L("Failed to create reservation", "ቦታ ማስያዝ መፍጠር አልተሳካም።"))
    }
  }

  const handleCancel = async (reservationId: string) => {
    try {
      const response = await fetch(`/api/reservation/${reservationId}`, {
        method: "DELETE",
      })

      const data = await response.json()
      if (data.success) {
        toast.success(L("Reservation cancelled successfully!", "ቦታ ማስያዝ በተሳካ ሁኔታ ተሰርዟል።"))
        fetchReservations()
      } else {
        toast.error(data.message || L("Failed to cancel reservation", "ቦታ ማስያዝን መሰረዝ አልተሳካም።"))
      }
    } catch (error) {
      toast.error(L("Failed to cancel reservation", "ቦታ ማስያዝን መሰረዝ አልተሳካም።"))
    }
  }

  const getStatusColor = (status: ReservationStatus) => {
    switch (status) {
      case "CONFIRMED":
        return "bg-green-500"
      case "PENDING":
        return "bg-yellow-500"
      case "CANCELLED":
        return "bg-red-500"
      case "COMPLETED":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>{L("Loading...", "በመጫን ላይ...")}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">
          {L("My Reservations", "የእኔ ቦታ ማስያዞች")}
        </h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90">
              <Calendar className="mr-2 h-4 w-4" />
              {L("New Reservation", "አዲስ ቦታ ማስያዝ")}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e]">
            <DialogHeader>
              <DialogTitle className="text-white">
                {L("Create New Reservation", "አዲስ ቦታ ማስያዝ ይፍጠሩ")}
              </DialogTitle>
              <DialogDescription className="text-white/80">
                {L("Book a table for your dining experience", "ለመመገብዎ ጊዜ ጠረጴዛ ያስይዙ")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="tableNumber" className="text-white">
                  {L("Table Number", "የጠረጴዛ ቁጥር")}
                </Label>
                <Select
                  value={formData.tableNumber}
                  onValueChange={(value) => setFormData({ ...formData, tableNumber: value })}
                >
                  <SelectTrigger className="bg-[#932b9e] border-[#662b9e] text-white">
                    <SelectValue placeholder={L("Select a table", "ጠረጴዛ ይምረጡ")} />
                  </SelectTrigger>
                  <SelectContent className="bg-[#932b9e] border-[#662b9e]">
                    {tables.map((table) => (
                      <SelectItem
                        key={table._id}
                        value={table.tableNumber}
                        className="text-white hover:bg-[#662b9e]"
                      >
                        {L("Table", "ጠረጴዛ")} {table.tableNumber} ({L("Capacity", "መቀመጫዎች")}: {table.capacity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="reservationDate" className="text-white">
                  {L("Date", "ቀን")}
                </Label>
                <Input
                  id="reservationDate"
                  type="date"
                  value={formData.reservationDate}
                  onChange={(e) => setFormData({ ...formData, reservationDate: e.target.value })}
                  className="bg-[#932b9e] border-[#662b9e] text-white"
                  required
                />
              </div>
              <div>
                <Label htmlFor="reservationTime" className="text-white">
                  {L("Time", "ሰዓት")}
                </Label>
                <Input
                  id="reservationTime"
                  type="time"
                  value={formData.reservationTime}
                  onChange={(e) => setFormData({ ...formData, reservationTime: e.target.value })}
                  className="bg-[#932b9e] border-[#662b9e] text-white"
                  required
                />
              </div>
              <div>
                <Label htmlFor="numberOfGuests" className="text-white">
                  {L("Number of Guests", "የእንግዶች ብዛት")}
                </Label>
                <Input
                  id="numberOfGuests"
                  type="number"
                  min="1"
                  value={formData.numberOfGuests}
                  onChange={(e) => {
                    const value = e.target.value === "" ? 1 : parseInt(e.target.value, 10)
                    setFormData({ ...formData, numberOfGuests: isNaN(value) ? 1 : value })
                  }}
                  className="bg-[#932b9e] border-[#662b9e] text-white"
                  required
                />
              </div>
              <div>
                <Label htmlFor="specialRequests" className="text-white">
                  {L("Special Requests (Optional)", "ልዩ ጥያቄዎች (እንደ ፈቃድ)")}
                </Label>
                <Input
                  id="specialRequests"
                  value={formData.specialRequests}
                  onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                  className="bg-[#932b9e] border-[#662b9e] text-white"
                  placeholder={L("Any special requests...", "ልዩ ጥያቄዎች ካሉ እዚህ ይጻፉ...")}
                />
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90">
                {L("Create Reservation", "ቦታ ማስያዝ ይፍጠሩ")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-white/80">Loading reservations...</p>
        </div>
      ) : reservations.length === 0 ? (
        <Card className="bg-[#932b9e] border-2 border-[#662b9e]">
          <CardContent className="py-20 text-center">
            <Calendar className="h-16 w-16 mx-auto mb-4 text-white/50" />
          <h3 className="text-xl font-bold mb-2 text-white">
            {L("No Reservations Yet", "እስካሁን ምንም ቦታ ማስያዝ የለም።")}
          </h3>
          <p className="text-white/80 mb-4">
            {L("Create your first reservation to get started!", "ለመጀመር የመጀመሪያ ቦታ ማስያዝዎን ይፍጠሩ።")}
          </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {reservations.map((reservation) => (
            <Card key={reservation._id} className="bg-[#932b9e] border-2 border-[#662b9e] hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-white">
                    {L("Table", "ጠረጴዛ")} {reservation.tableNumber}
                  </CardTitle>
                  <Badge className={getStatusColor(reservation.status)}>
                    {reservation.status}
                  </Badge>
                </div>
                <CardDescription className="text-white/80">
                  {reservation.confirmationCode}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-white/90">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(reservation.reservationDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-white/90">
                  <Clock className="h-4 w-4" />
                  <span>{reservation.reservationTime}</span>
                </div>
                <div className="flex items-center gap-2 text-white/90">
                  <Users className="h-4 w-4" />
                  <span>{reservation.numberOfGuests} Guests</span>
                </div>
                {reservation.specialRequests && (
                  <div className="flex items-start gap-2 text-white/90">
                    <MapPin className="h-4 w-4 mt-1" />
                    <span className="text-sm">{reservation.specialRequests}</span>
                  </div>
                )}
                {reservation.status === "PENDING" || reservation.status === "CONFIRMED" ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleCancel(reservation._id)}
                    className="w-full"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Cancel Reservation
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

