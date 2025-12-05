"use client"

import { useState, useEffect } from "react"
import { Toaster, toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { Bar } from "react-chartjs-2"
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js"
import { Search, Plus, Edit, Trash2 } from "lucide-react"
import { useLocale } from "@/lib/locale-context"

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

interface Feedback {
  _id: string
  fullName: string
  rating?: number
  message: string
  visibility: "PRIVATE" | "PUBLIC"
  createdAt: string
  updatedAt: string
}

const ITEMS_PER_PAGE = 5

export default function FeedbackManagement() {
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([])
  const [filteredFeedback, setFilteredFeedback] = useState<Feedback[]>([])
  const [newFeedback, setNewFeedback] = useState<Partial<Feedback>>({
    fullName: "",
    rating: 0,
    message: "",
    visibility: "PRIVATE",
  })
  const [editingFeedback, setEditingFeedback] = useState<Feedback | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  useEffect(() => {
    fetchFeedback()
  }, [])

  useEffect(() => {
    const filtered = feedbackList.filter(
      (feedback) =>
        feedback.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        feedback.message.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    setFilteredFeedback(filtered)
    setCurrentPage(1)
  }, [searchTerm, feedbackList])

  const fetchFeedback = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/feedback")
      const data = await response.json()
      if (data.success) {
        setFeedbackList(data.feedback)
        setFilteredFeedback(data.feedback)
      }
    } catch (error) {
      console.error("Error fetching feedback:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newFeedback),
      })
      const data = await response.json()
      if (response.ok && data.success) {
        toast.success(L("Feedback added successfully", "አስተያየቱ በተሳካ ሁኔታ ታክሏል።"))
        fetchFeedback()
        setNewFeedback({ fullName: "", rating: 0, message: "", visibility: "PRIVATE" })
        setIsAddModalOpen(false)
      } else {
        toast.error(data.message || L("Failed to add feedback", "አስተያየትን መጨመር አልተሳካም።"))
      }
    } catch (error) {
      console.error("Error adding feedback:", error)
      toast.error(L("An error occurred while adding feedback", "አስተያየትን በመጨመር ላይ ስህተት ተፈጥሯል።"))
    }
  }

  const handleUpdateFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFeedback) return
    try {
      const response = await fetch(`/api/feedback/${editingFeedback._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingFeedback),
      })
      const data = await response.json()
      if (response.ok && data.success) {
        toast.success(L("Feedback updated successfully", "አስተያየቱ በተሳካ ሁኔታ ተዘምኗል።"))
        fetchFeedback()
        setEditingFeedback(null)
        setIsEditModalOpen(false)
      } else {
        toast.error(data.message || L("Failed to update feedback", "አስተያየትን ማዘመን አልተሳካም።"))
      }
    } catch (error) {
      console.error("Error updating feedback:", error)
      toast.error(L("An error occurred while updating feedback", "አስተያየትን በማዘመን ላይ ስህተት ተፈጥሯል።"))
    }
  }

  const handleDeleteFeedback = async (id: string) => {
    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: "DELETE",
      })
      const data = await response.json()
      if (response.ok && data.success) {
        toast.success(L("Feedback deleted successfully", "አስተያየቱ በተሳካ ሁኔታ ተሰርዟል።"))
        fetchFeedback()
      } else {
        toast.error(data.message || L("Failed to delete feedback", "አስተያየትን መሰረዝ አልተሳካም።"))
      }
    } catch (error) {
      console.error("Error deleting feedback:", error)
      toast.error(L("An error occurred while deleting feedback", "አስተያየትን በመሰረዝ ላይ ስህተት ተፈጥሯል።"))
    }
  }

  const paginatedFeedback = filteredFeedback.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)

  const totalPages = Math.ceil(filteredFeedback.length / ITEMS_PER_PAGE)

  const chartData = {
    labels: ["1", "2", "3", "4", "5"],
    datasets: [
      {
        label: "Ratings Distribution",
        data: [1, 2, 3, 4, 5].map((rating) => feedbackList.filter((f) => f.rating === rating).length),
        backgroundColor: "rgba(75, 192, 192, 0.6)",
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "Feedback Ratings Distribution",
      },
    },
  }

  return (
    <div className="container mx-auto p-4 space-y-8">
      <Toaster position="top-right" />
      <h1 className="text-3xl font-bold">
        {L("Feedback Management Dashboard", "የአስተያየት አስተዳደር ዳሽቦርድ")}
      </h1>

      <div className="flex justify-between items-center">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            className="pl-8"
            placeholder={L("Search feedback...", "አስተያየቶችን ይፈልጉ...")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> {L("Add Feedback", "አስተያየት ይጨምሩ")}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e]">
            <DialogHeader>
              <DialogTitle className="text-white">{L("Add New Feedback", "አዲስ አስተያየት ይጨምሩ")}</DialogTitle>
              <DialogDescription className="text-white/80">
                {L("Fill in the details to add new feedback.", "አዲስ አስተያየት ለመጨመር ዝርዝሮቹን ይሙሉ።")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddFeedback} className="space-y-4">
              <Input
                placeholder={L("Full Name", "ሙሉ ስም")}
                value={newFeedback.fullName}
                onChange={(e) => setNewFeedback({ ...newFeedback, fullName: e.target.value })}
              />
              <Input
                type="number"
                placeholder={L("Rating", "ደረጃ")}
                value={newFeedback.rating}
                onChange={(e) => setNewFeedback({ ...newFeedback, rating: Number.parseInt(e.target.value, 10) })}
              />
              <Textarea
                placeholder={L("Message", "መልዕክት")}
                value={newFeedback.message}
                onChange={(e) => setNewFeedback({ ...newFeedback, message: e.target.value })}
              />
              <Select
                value={newFeedback.visibility}
                onValueChange={(value) => setNewFeedback({ ...newFeedback, visibility: value as "PRIVATE" | "PUBLIC" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={L("Select visibility", "የመታየት ደረጃ ይምረጡ")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRIVATE">{L("Private", "ግል-ብቻ")}</SelectItem>
                  <SelectItem value="PUBLIC">{L("Public", "የሕዝብ")}</SelectItem>
                </SelectContent>
              </Select>
              <DialogFooter>
                <Button type="submit">{L("Add Feedback", "አስተያየት ይጨምሩ")}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

    

      <Card>
        <CardHeader>
          <CardTitle>{L("Feedback List", "የአስተያየት ዝርዝር")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{L("Name", "ስም")}</TableHead>
                  <TableHead>{L("Rating", "ደረጃ")}</TableHead>
                  <TableHead>{L("Message", "መልዕክት")}</TableHead>
                  <TableHead>{L("Visibility", "የመታየት ደረጃ")}</TableHead>
                  <TableHead>{L("Created At", "የተፈጠረበት ጊዜ")}</TableHead>
                  <TableHead>{L("Actions", "ተግባራት")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedFeedback.map((feedback) => (
                  <TableRow key={feedback._id}>
                    <TableCell>{feedback.fullName}</TableCell>
                    <TableCell>{feedback.rating}</TableCell>
                    <TableCell>{feedback.message.substring(0, 50)}...</TableCell>
                    <TableCell>{feedback.visibility}</TableCell>
                    <TableCell>{new Date(feedback.createdAt).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="icon" 
                              onClick={() => {
                                setEditingFeedback(feedback)
                                setIsEditModalOpen(true)
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-[#662b9e] border-2 border-[#932b9e] text-white">
                            <DialogHeader>
                              <DialogTitle className="text-white">{L("Edit Feedback", "አስተያየትን ያርትዑ")}</DialogTitle>
                              <DialogDescription className="text-white/80">
                                {L("Update the feedback details.", "የአስተያየቱን ዝርዝር ያዘምኑ።")}
                              </DialogDescription>
                            </DialogHeader>
                            {editingFeedback && (
                              <form onSubmit={handleUpdateFeedback} className="space-y-4">
                                <Input
                                  placeholder={L("Full Name", "ሙሉ ስም")}
                                  value={editingFeedback.fullName}
                                  onChange={(e) => setEditingFeedback({ ...editingFeedback, fullName: e.target.value })}
                                />
                                <Input
                                  type="number"
                                  placeholder={L("Rating", "ደረጃ")}
                                  value={editingFeedback.rating}
                                  onChange={(e) =>
                                    setEditingFeedback({
                                      ...editingFeedback,
                                      rating: Number.parseInt(e.target.value, 10),
                                    })
                                  }
                                />
                                <Textarea
                                  placeholder={L("Message", "መልዕክት")}
                                  value={editingFeedback.message}
                                  onChange={(e) => setEditingFeedback({ ...editingFeedback, message: e.target.value })}
                                />
                                <Select
                                  value={editingFeedback.visibility}
                                  onValueChange={(value) =>
                                    setEditingFeedback({
                                      ...editingFeedback,
                                      visibility: value as "PRIVATE" | "PUBLIC",
                                    })
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder={L("Select visibility", "የመታየት ደረጃ ይምረጡ")} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="PRIVATE">{L("Private", "ግል-ብቻ")}</SelectItem>
                                    <SelectItem value="PUBLIC">{L("Public", "የሕዝብ")}</SelectItem>
                                  </SelectContent>
                                </Select>
                                <DialogFooter>
                                  <Button type="submit">{L("Update Feedback", "አስተያየትን ያዘምኑ")}</Button>
                                </DialogFooter>
                              </form>
                            )}
                          </DialogContent>
                        </Dialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="icon">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{L("Are you sure?", "እርግጠኛ ዎት ነዎት?")}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {L(
                                  "This action cannot be undone. This will permanently delete the feedback.",
                                  "ይህ እርምጃ አይቀለበስም። አስተያየቱ በዘላለም ይሰረዛል።",
                                )}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{L("Cancel", "ተወው")}</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteFeedback(feedback._id)}>
                                {L("Delete", "ሰርዝ")}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))} />
              </PaginationItem>
              {[...Array(totalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink isActive={currentPage === i + 1} onClick={() => setCurrentPage(i + 1)}>
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </CardFooter>
      </Card>
    </div>
  )
}

