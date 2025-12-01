"use client"

import { useState, useEffect } from "react"
import { toast } from "react-hot-toast"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, QrCode, Edit, Trash2, RefreshCw, MapPin } from "lucide-react"
import Image from "next/image"

type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "CLEANING" | "OUT_OF_SERVICE"

type TableData = {
  _id: string
  tableNumber: string
  name?: string
  capacity: number
  status: TableStatus
  location?: {
    x?: number
    y?: number
    section?: string
  }
  qrCode?: string
  currentOrder?: any
  isActive: boolean
}

const statusColors: Record<TableStatus, string> = {
  AVAILABLE: "bg-green-500",
  OCCUPIED: "bg-red-500",
  RESERVED: "bg-yellow-500",
  CLEANING: "bg-blue-500",
  OUT_OF_SERVICE: "bg-gray-500",
}

const statusLabels: Record<TableStatus, string> = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
  CLEANING: "Cleaning",
  OUT_OF_SERVICE: "Out of Service",
}

export default function TablesPage() {
  const [tables, setTables] = useState<TableData[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTable, setEditingTable] = useState<TableData | null>(null)
  const [formData, setFormData] = useState({
    tableNumber: "",
    name: "",
    capacity: 4,
    status: "AVAILABLE" as TableStatus,
    section: "",
  })

  const fetchTables = async () => {
    try {
      const response = await fetch("/api/table")
      const data = await response.json()
      if (data.success) {
        setTables(data.data)
      }
    } catch (error) {
      toast.error("Failed to fetch tables")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTables()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form data
    if (!formData.tableNumber || formData.tableNumber.trim() === "") {
      toast.error("Table number is required")
      return
    }
    
    if (!formData.capacity || formData.capacity < 1) {
      toast.error("Capacity must be at least 1")
      return
    }
    
    try {
      const payload = {
        tableNumber: formData.tableNumber.trim(),
        name: formData.name?.trim() || undefined,
        capacity: Number(formData.capacity), // Ensure it's a number
        status: formData.status,
        location: formData.section ? { section: formData.section.trim() } : undefined,
      }

      if (editingTable) {
        const response = await fetch(`/api/table/${editingTable._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await response.json()
        if (data.success) {
          toast.success("Table updated successfully")
          setIsDialogOpen(false)
          resetForm()
          fetchTables()
        } else {
          toast.error(data.message || data.errors?.join(", ") || "Failed to update table")
        }
      } else {
        const response = await fetch("/api/table", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const data = await response.json()
        if (data.success) {
          toast.success("Table created successfully")
          setIsDialogOpen(false)
          resetForm()
          fetchTables()
        } else {
          // Show detailed error message
          const errorMsg = data.errors 
            ? Array.isArray(data.errors) 
              ? data.errors.map((e: any) => typeof e === 'string' ? e : e.message || JSON.stringify(e)).join(", ")
              : JSON.stringify(data.errors)
            : data.message || "Failed to create table"
          console.error("Table creation error:", data)
          toast.error(errorMsg)
        }
      }
    } catch (error) {
      console.error("Error submitting table:", error)
      toast.error("An error occurred while saving the table")
    }
  }

  const resetForm = () => {
    setFormData({
      tableNumber: "",
      name: "",
      capacity: 4,
      status: "AVAILABLE",
      section: "",
    })
    setEditingTable(null)
  }

  const handleEdit = (table: TableData) => {
    setEditingTable(table)
    setFormData({
      tableNumber: table.tableNumber,
      name: table.name || "",
      capacity: table.capacity,
      status: table.status,
      section: table.location?.section || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this table?")) return

    try {
      const response = await fetch(`/api/table/${id}`, {
        method: "DELETE",
      })
      const data = await response.json()
      if (data.success) {
        toast.success("Table deleted successfully")
        fetchTables()
      } else {
        toast.error(data.message || "Failed to delete table")
      }
    } catch (error) {
      toast.error("An error occurred")
    }
  }

  const generateQR = async (id: string) => {
    try {
      const response = await fetch(`/api/table/${id}/qr`)
      const data = await response.json()
      if (data.success) {
        toast.success("QR code generated successfully")
        fetchTables()
      } else {
        toast.error("Failed to generate QR code")
      }
    } catch (error) {
      toast.error("An error occurred")
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Table Management</h1>
          <p className="text-white/80 mt-1">Manage restaurant tables and floor plan</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} className="bg-primary hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              Add Table
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e] text-white">
            <DialogHeader>
              <DialogTitle>{editingTable ? "Edit Table" : "Add New Table"}</DialogTitle>
              <DialogDescription className="text-white/80">
                {editingTable ? "Update table information" : "Create a new table"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-white font-bold">Table Number *</label>
                <Input
                  value={formData.tableNumber}
                  onChange={(e) => setFormData({ ...formData, tableNumber: e.target.value })}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">Table Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Window Table 1"
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">Capacity *</label>
                <Input
                  type="number"
                  value={isNaN(formData.capacity) ? "" : formData.capacity}
                  onChange={(e) => {
                    const inputValue = e.target.value
                    // Handle empty string - set to default value
                    if (inputValue === "" || inputValue === null || inputValue === undefined) {
                      setFormData({ ...formData, capacity: 1 })
                      return
                    }
                    const value = parseInt(inputValue, 10)
                    // Only update if it's a valid number
                    if (!isNaN(value) && value >= 1) {
                      setFormData({ ...formData, capacity: value })
                    }
                  }}
                  min={1}
                  required
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">Section</label>
                <Input
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  placeholder="e.g., Main Dining, Outdoor"
                  className="mt-1 bg-[#932b9e] border-[#662b9e] text-white"
                />
              </div>
              <div>
                <label className="text-white font-bold">Status *</label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as TableStatus })}
                >
                  <SelectTrigger className="mt-1 bg-[#662b9e] border-[#932b9e] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value} className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary hover:bg-primary/90">
                  {editingTable ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={fetchTables} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="text-white">Loading tables...</div>
      ) : (
        <Card className="bg-card text-white">
          <CardHeader>
            <CardTitle>All Tables ({tables.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Table #</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Current Order</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tables.map((table) => (
                  <TableRow key={table._id}>
                    <TableCell className="font-bold">{table.tableNumber}</TableCell>
                    <TableCell>{table.name || "-"}</TableCell>
                    <TableCell>{table.capacity}</TableCell>
                    <TableCell>
                      {table.location?.section ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {table.location.section}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`${statusColors[table.status]} text-white`}
                      >
                        {statusLabels[table.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {table.currentOrder ? (
                        <Badge className="bg-blue-500 text-white">
                          {table.currentOrder.orderNumber}
                        </Badge>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {table.qrCode && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <QrCode className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e] text-white">
                              <DialogHeader>
                                <DialogTitle>QR Code - Table {table.tableNumber}</DialogTitle>
                              </DialogHeader>
                              <div className="flex justify-center">
                                <Image
                                  src={table.qrCode}
                                  alt={`QR Code for Table ${table.tableNumber}`}
                                  width={300}
                                  height={300}
                                />
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateQR(table._id)}
                        >
                          <QrCode className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(table)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(table._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

