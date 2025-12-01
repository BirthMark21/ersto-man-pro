"use client"

import { useState, useEffect } from "react"
import * as React from "react"
import { useRouter } from "next/navigation"
import { Button, type ButtonProps } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Toaster, toast } from "react-hot-toast"
import { Loader2, Plus, Search, Edit, Trash, User, Phone, Clock, CheckCircle, XCircle } from "lucide-react"

// Interfaces
interface Waitress {
  _id: string
  name: string
  phone: string
  shift: Shift
  isActive: boolean
  createdAt: string
  updatedAt: string
}

enum Shift {
  MORNING = "Morning",
  EVENING = "Evening",
  FULL_DAY = "Full Day",
}

// Server Actions
async function fetchWaitresses(): Promise<Waitress[]> {
  const res = await fetch("/api/waitress")
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Failed to fetch waitresses" }))
    throw new Error(error.message || "Failed to fetch waitresses")
  }
  const data = await res.json()
  // API returns array directly
  return Array.isArray(data) ? data : []
}

async function addWaitress(waitress: Omit<Waitress, "_id" | "createdAt" | "updatedAt">): Promise<Waitress> {
  const res = await fetch("/api/waitress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(waitress),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.message || "Failed to add waitress")
  }
  // API returns { message, id }, construct the waitress object directly to avoid extra fetch
  return {
    _id: data.id || "",
    ...waitress,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as Waitress
}

async function updateWaitress(id: string, waitress: Partial<Waitress>): Promise<Waitress> {
  const res = await fetch(`/api/waitress/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(waitress),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.message || "Failed to update waitress")
  }
  // API returns { message }, merge with existing waitress data to avoid extra fetch
  // The frontend will merge this with the existing waitress in the state
  return {
    _id: id,
    ...waitress,
    updatedAt: new Date().toISOString(),
  } as Waitress
}

async function deleteWaitress(id: string): Promise<void> {
  const res = await fetch(`/api/waitress/${id}`, {
    method: "DELETE",
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.message || "Failed to delete waitress")
  }
}

// Main Component
export default function WaitressManagement() {
  const [waitresses, setWaitresses] = useState<Waitress[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [shiftFilter, setShiftFilter] = useState<Shift | "All">("All")
  const [activeFilter, setActiveFilter] = useState<boolean | "All">("All")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingWaitress, setEditingWaitress] = useState<Waitress | null>(null)
  const router = useRouter()

  useEffect(() => {
    loadWaitresses()
  }, [])

  async function loadWaitresses() {
    setLoading(true)
    try {
      const data = await fetchWaitresses()
      setWaitresses(data)
    } catch (error) {
      toast.error("Failed to load waitresses")
    } finally {
      setLoading(false)
    }
  }

  const filteredWaitresses = waitresses
    .filter((w) => w && w.name)
    .filter(
      (w) =>
        w.name.toLowerCase().includes(search.toLowerCase()) &&
        (shiftFilter === "All" || w.shift === shiftFilter) &&
        (activeFilter === "All" || w.isActive === activeFilter),
    )

  async function handleAddWaitress(waitress: Omit<Waitress, "_id" | "createdAt" | "updatedAt">) {
    try {
      const newWaitress = await addWaitress(waitress)
      setWaitresses([...waitresses, newWaitress])
      toast.success("Waitress added successfully")
      setIsDialogOpen(false)
      setEditingWaitress(null)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to add waitress"
      toast.error(errorMessage)
    }
  }

  async function handleUpdateWaitress(id: string, updatedWaitress: Partial<Waitress>) {
    try {
      const updated = await updateWaitress(id, updatedWaitress)
      // Merge with existing waitress data to preserve all fields
      setWaitresses(waitresses.map((w) => (w._id === id ? { ...w, ...updated } : w)))
      toast.success("Waitress updated successfully")
      setIsDialogOpen(false)
      setEditingWaitress(null)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to update waitress"
      toast.error(errorMessage)
    }
  }

  async function handleDeleteWaitress(id: string) {
    try {
      await deleteWaitress(id)
      setWaitresses(waitresses.filter((w) => w._id !== id))
      toast.success("Waitress deleted successfully")
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to delete waitress"
      toast.error(errorMessage)
    }
  }

  return (
    <div className="container mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <Toaster position="top-right" />
      <h1 className="text-4xl font-bold mb-8 text-center text-primary">Waitress Management</h1>

      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Input
              placeholder="Search waitresses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
          <Select value={shiftFilter} onValueChange={(value: string) => setShiftFilter(value as Shift | "All")}>
            <SelectTrigger className="w-full sm:w-36 bg-[#662b9e] border-[#932b9e] text-white">
              <SelectValue placeholder="Filter by shift" />
            </SelectTrigger>
            <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
              <SelectItem value="All" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">All Shifts</SelectItem>
              <SelectItem value={Shift.MORNING} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.MORNING}</SelectItem>
              <SelectItem value={Shift.EVENING} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.EVENING}</SelectItem>
              <SelectItem value={Shift.FULL_DAY} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.FULL_DAY}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={activeFilter === "All" ? "All" : activeFilter.toString()}
            onValueChange={(value: string) => setActiveFilter(value === "All" ? "All" : value === "true")}
          >
            <SelectTrigger className="w-full sm:w-36 bg-[#662b9e] border-[#932b9e] text-white">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
              <SelectItem value="All" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">All Status</SelectItem>
              <SelectItem value="true" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">Active</SelectItem>
              <SelectItem value="false" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Dialog 
          open={isDialogOpen} 
          onOpenChange={(open: boolean) => {
            setIsDialogOpen(open)
            if (!open) {
              setEditingWaitress(null)
            }
          }}
        >
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" /> Add Waitress
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e] text-white">
            <DialogHeader>
              <DialogTitle className="text-white">{editingWaitress ? "Edit Waitress" : "Add New Waitress"}</DialogTitle>
            </DialogHeader>
            <WaitressForm
              onSubmit={editingWaitress ? (data) => handleUpdateWaitress(editingWaitress._id, data) : handleAddWaitress}
              initialData={editingWaitress || undefined}
              onSuccess={() => {
                setIsDialogOpen(false)
                setEditingWaitress(null)
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Shift</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredWaitresses.map((waitress) => (
                <TableRow key={waitress._id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      <User className="mr-2 h-4 w-4 text-gray-400" />
                      {waitress.name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Phone className="mr-2 h-4 w-4 text-gray-400" />
                      {waitress.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Clock className="mr-2 h-4 w-4 text-gray-400" />
                      {waitress.shift}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      {waitress.isActive ? (
                        <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4 text-red-500" />
                      )}
                      {waitress.isActive ? "Active" : "Inactive"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        {...({ variant: "outline", size: "sm" } as any)}
                        onClick={() => {
                          setEditingWaitress(waitress)
                          setIsDialogOpen(true)
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button {...({ variant: "destructive", size: "sm" } as any)} onClick={() => handleDeleteWaitress(waitress._id)}>
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

// Waitress Form Component
function WaitressForm({
  onSubmit,
  initialData,
  onSuccess,
}: {
  onSubmit: (data: Omit<Waitress, "_id" | "createdAt" | "updatedAt">) => void | Promise<void>
  initialData?: Waitress
  onSuccess?: () => void
}) {
  const [name, setName] = useState(initialData?.name || "")
  const [phone, setPhone] = useState(initialData?.phone || "")
  const [shift, setShift] = useState<Shift>(initialData?.shift || Shift.MORNING)
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true)

  // Reset form when initialData changes
  React.useEffect(() => {
    if (initialData) {
      setName(initialData.name || "")
      setPhone(initialData.phone || "")
      setShift(initialData.shift || Shift.MORNING)
      setIsActive(initialData.isActive ?? true)
    } else {
      setName("")
      setPhone("")
      setShift(Shift.MORNING)
      setIsActive(true)
    }
  }, [initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSubmit({ name, phone, shift, isActive })
    onSuccess?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <div className="relative">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="pl-10" />
          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        </div>
      </div>
      <div>
        <Label htmlFor="phone" className="text-white">Phone</Label>
        <div className="relative">
          <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required className="pl-10 bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white/70" />
          <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        </div>
      </div>
      <div>
        <Label htmlFor="shift" className="text-white">Shift</Label>
        <Select value={shift} onValueChange={(value: string) => setShift(value as Shift)}>
          <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
            <SelectValue placeholder="Select shift" />
          </SelectTrigger>
          <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
            <SelectItem value={Shift.MORNING} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.MORNING}</SelectItem>
            <SelectItem value={Shift.EVENING} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.EVENING}</SelectItem>
            <SelectItem value={Shift.FULL_DAY} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">{Shift.FULL_DAY}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center space-x-2">
        <Switch id="isActive" checked={isActive} onCheckedChange={setIsActive} />
        <Label htmlFor="isActive" className="text-white">Active</Label>
      </div>
      <Button type="submit" className="w-full">
        Submit
      </Button>
    </form>
  )
}

