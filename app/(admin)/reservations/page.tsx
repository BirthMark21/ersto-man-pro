"use client"

import { useState, useEffect } from "react"
import { toast } from "react-hot-toast"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Plus, Edit, Trash2, RefreshCw, CheckCircle, XCircle } from "lucide-react"
import { useLocale } from "@/lib/locale-context"

type ReservationStatus = "PENDING" | "CONFIRMED" | "SEATED" | "COMPLETED" | "CANCELLED" | "NO_SHOW"

type Reservation = {
  _id: string
  customerName: string
  customerEmail?: string
  customerPhone: string
  tableNumber: string
  reservationDate: string
  reservationTime: string
  numberOfGuests: number
  status: ReservationStatus
  specialRequests?: string
  confirmationCode?: string
}

const statusColors: Record<ReservationStatus, string> = {
  PENDING: "bg-yellow-500",
  CONFIRMED: "bg-green-500",
  SEATED: "bg-blue-500",
  COMPLETED: "bg-gray-500",
  CANCELLED: "bg-red-500",
  NO_SHOW: "bg-orange-500",
}

export default function ReservationsPage() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const statusLabels: Record<ReservationStatus, string> = {
    PENDING: L("Pending", "በመጠባበቅ ላይ"),
    CONFIRMED: L("Confirmed", "ቦታ ተረጋገጠ"),
    SEATED: L("Seated", "ተቀምጧል"),
    COMPLETED: L("Completed", "ቦታ ማስያዝ ተጠናቋል"),
    CANCELLED: L("Cancelled", "ቦታ ማስያዝ ተሰርዟል"),
    NO_SHOW: L("No Show", "ደንበኛው አልተገኘም"),
  }
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [tables, setTables] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null)
  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    tableNumber: "",
    reservationDate: new Date(),
    reservationTime: "",
    numberOfGuests: 2,
    specialRequests: "",
  })

  useEffect(() => {
    fetchReservations()
    fetchTables()
  }, [])

  const fetchReservations = async () => {
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd")
      const response = await fetch(`/api/reservation?date=${dateStr}`)
      const data = await response.json()
      if (data.success) {
        setReservations(data.data)
      }
    } catch (error) {
      toast.error(L("Failed to fetch reservations", "ቀረፃዎችን ማመጣት አልተሳካም።"))
    } finally {
      setLoading(false)
    }
  }

  const fetchTables = async () => {
    try {
      const response = await fetch("/api/table")
      const data = await response.json()
      if (data.success) {
        setTables(data.data)
      }
    } catch (error) {
      console.error("Failed to fetch tables:", error)
    }
  }

  useEffect(() => {
    fetchReservations()
  }, [selectedDate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        ...formData,
        reservationDate: format(formData.reservationDate, "yyyy-MM-dd"),
      }

      if (editingReservation) {
        const response = await fetch(`/api/reservation/${editingReservation._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await response.json()
        if (data.success) {
          toast.success(L("Reservation updated successfully", "ቀረፃው በተሳካ ሁኔታ ተዘምኗል።"))
          setIsDialogOpen(false)
          resetForm()
          fetchReservations()
        } else {
          toast.error(data.message || L("Failed to update reservation", "ቀረፃውን ማዘመን አልተሳካም።"))
        }
      } else {
        const response = await fetch("/api/reservation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await response.json()
        if (data.success) {
          toast.success(L("Reservation created successfully", "ቀረፃው በተሳካ ሁኔታ ተፈጥሯል።"))
          setIsDialogOpen(false)
          resetForm()
          fetchReservations()
        } else {
          toast.error(data.message || L("Failed to create reservation", "ቀረፃን መፍጠር አልተሳካም።"))
        }
      }
    } catch (error) {
      toast.error(L("An error occurred", "ስህተት ተፈጥሯል።"))
    }
  }

  const resetForm = () => {
    setFormData({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      tableNumber: "",
      reservationDate: new Date(),
      reservationTime: "",
      numberOfGuests: 2,
      specialRequests: "",
    })
    setEditingReservation(null)
  }

  const handleEdit = (reservation: Reservation) => {
    setEditingReservation(reservation)
    setFormData({
      customerName: reservation.customerName,
      customerEmail: reservation.customerEmail || "",
      customerPhone: reservation.customerPhone,
      tableNumber: reservation.tableNumber,
      reservationDate: new Date(reservation.reservationDate),
      reservationTime: reservation.reservationTime,
      numberOfGuests: reservation.numberOfGuests,
      specialRequests: reservation.specialRequests || "",
    })
    setIsDialogOpen(true)
  }

  const handleStatusUpdate = async (id: string, newStatus: ReservationStatus) => {
    try {
      const response = await fetch(`/api/reservation/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      const data = await response.json()
      if (data.success) {
        toast.success(L("Reservation status updated", "የቀረፃው ሁኔታ ተዘምኗል።"))
        fetchReservations()
      } else {
        toast.error(data.message || L("Failed to update status", "ሁኔታን ማዘመን አልተሳካም።"))
      }
    } catch (error) {
      toast.error(L("An error occurred", "ስህተት ተፈጥሯል።"))
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">
            {L("Reservations", "ቦታ ማስያዝ")}
          </h1>
          <p className="text-white/80 mt-1">
            {L("Manage restaurant reservations", "የሬስቶራንት ቦታ ማስያዝን ያስተዳድሩ")}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} className="bg-primary hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              {L("New Reservation", "አዲስ ቦታ ማስያዝ")}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e] text-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingReservation
                  ? L("Edit Reservation", "ቦታ ማስያዝን ያርትዑ")
                  : L("New Reservation", "አዲስ ቦታ ማስያዝ")}
              </DialogTitle>
              <DialogDescription className="text-white/80">
                {editingReservation
                  ? L("Update reservation details", "የቦታ ማስያዝ ዝርዝር ያዘምኑ")
                  : L("Create a new reservation", "አዲስ ቦታ ማስያዝ ይፍጠሩ")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-white font-bold">
                  {L("Customer Name *", "የደንበኛ ስም *")}
                </label>
                <Input
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Customer Phone *", "የደንበኛ ስልክ *")}
                </label>
                <Input
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Customer Email", "የደንበኛ ኢሜይል")}
                </label>
                <Input
                  type="email"
                  value={formData.customerEmail}
                  onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Table Number *", "የጠረጴዛ ቁጥር *")}
                </label>
                <select
                  value={formData.tableNumber}
                  onChange={(e) => setFormData({ ...formData, tableNumber: e.target.value })}
                  required
                  className="mt-1 w-full p-2 rounded-md bg-[#932b9e] border-[#662b9e] text-white border-2"
                >
                  <option value="">
                    {L("Select a table", "ጠረጴዛ ይምረጡ")}
                  </option>
                  {tables.map((table) => (
                    <option key={table._id} value={table.tableNumber}>
                      {L("Table", "ጠረጴዛ")} {table.tableNumber} ({table.capacity}{" "}
                      {L("seats", "መቀመጫዎች")})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Reservation Date *", "የቀረፃ ቀን *")}
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full mt-1 bg-background text-white justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(formData.reservationDate, "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-[#932b9e] border-[#662b9e] text-white">
                    <Calendar
                      mode="single"
                      selected={formData.reservationDate}
                      onSelect={(date) => date && setFormData({ ...formData, reservationDate: date })}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Reservation Time *", "የቀረፃ ሰዓት *")}
                </label>
                <Input
                  type="time"
                  value={formData.reservationTime}
                  onChange={(e) => setFormData({ ...formData, reservationTime: e.target.value })}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Number of Guests *", "የእንግዶች ብዛት *")}
                </label>
                <Input
                  type="number"
                  value={formData.numberOfGuests}
                  onChange={(e) => {
                    const value = e.target.value === "" ? 1 : parseInt(e.target.value, 10)
                    setFormData({ ...formData, numberOfGuests: isNaN(value) ? 1 : value })
                  }}
                  min={1}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">
                  {L("Special Requests", "ልዩ መረጃዎች / ጥያቄዎች")}
                </label>
                <textarea
                  value={formData.specialRequests}
                  onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                  className="mt-1 w-full p-2 rounded-md bg-background text-white border min-h-[100px]"
                  placeholder={L("Dietary restrictions, preferences, etc.", "የምግብ ገደቦች፣ ልዩ ፍላጎቶች ወዘተ")}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false)
                    resetForm()
                  }}
                >
                  {L("Cancel", "ተወው")}
                </Button>
                <Button type="submit" className="bg-primary hover:bg-primary/90">
                  {editingReservation ? L("Update", "ያዘምኑ") : L("Create", "ይፍጠሩ")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4 items-center">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="bg-background text-white">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {format(selectedDate, "PPP")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 bg-card text-white">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Button variant="outline" onClick={fetchReservations} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {L("Refresh", "እንደገና ይጫኑ")}
        </Button>
      </div>

      {loading ? (
        <div className="text-white">
          {L("Loading reservations...", "ቀረፃዎችን በመጫን ላይ...")}
        </div>
      ) : (
        <Card className="bg-card text-white">
          <CardHeader>
            <CardTitle>
              {L("Reservations for", "ቦታ ማስያዝ ለ")} {format(selectedDate, "PPP")} ({reservations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{L("Time", "ሰዓት")}</TableHead>
                  <TableHead>{L("Customer", "ደንበኛ")}</TableHead>
                  <TableHead>{L("Table", "ጠረጴዛ")}</TableHead>
                  <TableHead>{L("Guests", "እንግዶች")}</TableHead>
                  <TableHead>{L("Status", "ሁኔታ")}</TableHead>
                  <TableHead>{L("Actions", "ተግባራት")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.length === 0 ? (
                  <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-white/80">
                      {L("No reservations for this date", "ለዚህ ቀን ምንም ቦታ ማስያዝ የለም።")}
                    </TableCell>
                  </TableRow>
                ) : (
                  reservations.map((reservation) => (
                    <TableRow key={reservation._id}>
                      <TableCell className="font-bold">{reservation.reservationTime}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-bold text-white">{reservation.customerName}</div>
                          <div className="text-sm text-white/80">{reservation.customerPhone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold">
                        {L("Table", "ጠረጴዛ")} {reservation.tableNumber}
                      </TableCell>
                      <TableCell>{reservation.numberOfGuests}</TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[reservation.status]} text-white`}>
                          {statusLabels[reservation.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {reservation.status === "PENDING" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusUpdate(reservation._id, "CONFIRMED")}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                          {reservation.status === "CONFIRMED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusUpdate(reservation._id, "SEATED")}
                            >
                              {L("Seat", "አቀምጥ")}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(reservation)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

