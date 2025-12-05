"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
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
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "react-hot-toast"
import { motion, AnimatePresence } from "framer-motion"
import {
  FileVideo,
  FileIcon as FilePdf,
  FileAudio,
  FileText,
  Upload,
  Search,
  Trash2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Grid,
  List,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Download,
} from "lucide-react"
import ReactPlayer from "react-player"
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from "@/components/ui/table"
import { useLocale } from "@/lib/locale-context"

// Types
interface Training {
  _id: string
  title: string
  description: string
  type: "video" | "pdf" | "audio" | "text"
  fileUrl?: string
  uploadStatus: "pending" | "uploading" | "completed" | "failed"
  uploadProgress: number
}

export default function TrainingPage() {
  const { data: session } = useSession()
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)
  const userRole = session?.user?.role || ""
  const isCustomer = userRole === "CUSTOMER"
  const [trainings, setTrainings] = useState<Training[]>([])
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("title")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [selectedTraining, setSelectedTraining] = useState<Training | null>(null)
  const [newTraining, setNewTraining] = useState({
    title: "",
    description: "",
    type: "video" as const,
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const playerRef = useRef<ReactPlayer>(null)

  // Fetch trainings
  const fetchTrainings = useCallback(async () => {
    try {
      const response = await fetch("/api/training")
      const data = await response.json()
      // Extract the data array from the response
      setTrainings(data.data || data || [])
    } catch (error) {
      toast.error(L("Failed to fetch trainings", "የስልጠናዎችን መመጣት አልተሳካም።"))
      setTrainings([]) // Set empty array on error
    }
  }, [])

  useEffect(() => {
    fetchTrainings()
  }, [fetchTrainings])

  // Handle file selection with comprehensive validation
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const errors: string[] = []
    
    // Validate file type based on selected training type
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || ''
    const validExtensionsByType: Record<string, string[]> = {
      video: ['mp4', 'webm', 'mov', 'avi'],
      audio: ['mp3', 'wav', 'ogg', 'm4a'],
      pdf: ['pdf'],
      text: ['txt', 'md', 'doc', 'docx'],
    }

    const allowedExtensions = validExtensionsByType[newTraining.type] || []
    if (!allowedExtensions.includes(fileExtension)) {
      errors.push(`Invalid file type for ${newTraining.type} training. Allowed: ${allowedExtensions.join(', ')}`)
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024 // 100MB
    if (file.size > maxSize) {
      const fileSizeMB = (file.size / 1024 / 1024).toFixed(2)
      errors.push(`File size (${fileSizeMB} MB) exceeds maximum of 100 MB`)
    }

    // Validate file is not empty
    if (file.size === 0) {
      errors.push("File cannot be empty")
    }

    if (errors.length > 0) {
      toast.error(errors.join(". "))
      e.target.value = ""
      setSelectedFile(null)
      return
    }

    setSelectedFile(file)
      toast.success(
        L(
          `File selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
          `ፋይሉ ተመርጧል፡ ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
        ),
      )
  }

  // Submit training form with comprehensive validation
  const handleSubmit = async () => {
    const errors: string[] = []

    // Validate title
    const trimmedTitle = newTraining.title.trim()
    if (!trimmedTitle) {
      errors.push("Title is required")
    } else if (trimmedTitle.length > 200) {
      errors.push(`Title must be less than 200 characters (current: ${trimmedTitle.length})`)
    }

    // Validate description
    const trimmedDescription = newTraining.description.trim()
    if (!trimmedDescription) {
      errors.push("Description is required")
    } else if (trimmedDescription.length > 2000) {
      errors.push(`Description must be less than 2000 characters (current: ${trimmedDescription.length})`)
    }

    // Validate type
    if (!newTraining.type) {
      errors.push("Training type is required")
    }

    // Validate file
    if (!selectedFile) {
      errors.push("Please select a file to upload")
    } else {
      // Re-validate file type matches training type
      const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase() || ''
      const validExtensionsByType: Record<string, string[]> = {
        video: ['mp4', 'webm', 'mov', 'avi'],
        audio: ['mp3', 'wav', 'ogg', 'm4a'],
        pdf: ['pdf'],
        text: ['txt', 'md', 'doc', 'docx'],
      }
      const allowedExtensions = validExtensionsByType[newTraining.type] || []
      if (!allowedExtensions.includes(fileExtension)) {
        errors.push(`File type (.${fileExtension}) does not match ${newTraining.type} training type. Allowed: ${allowedExtensions.join(', ')}`)
      }
    }

    // Show all validation errors at once
    if (errors.length > 0) {
      toast.error(`Validation failed: ${errors.join('. ')}`)
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    
    const formData = new FormData()
    formData.append("title", newTraining.title.trim())
    formData.append("description", newTraining.description.trim())
    formData.append("type", newTraining.type)
    formData.append("file", selectedFile)

    try {
      // Use XMLHttpRequest for progress tracking
      const xhr = new XMLHttpRequest()

      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = Math.round((e.loaded / e.total) * 100)
          setUploadProgress(percentComplete)
        }
      })

      // Handle completion
      const response = await new Promise<{ success: boolean; data?: any; message?: string; error?: string }>((resolve, reject) => {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText)
              resolve(data)
            } catch (e) {
              resolve({ success: true, message: "Training created successfully" })
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText)
              // Extract detailed error message
              let errorMessage = errorData.error || errorData.message || "Upload failed"
              
              // If error has details array, show all errors
              if (errorData.details && Array.isArray(errorData.details)) {
                errorMessage = errorData.details.join('. ')
              }
              
              // Check for database errors and provide helpful message
              if (errorData.code === 'DATABASE_ERROR' || 
                  errorMessage.includes("Database") || 
                  errorMessage.includes("MongoDB") ||
                  errorMessage.includes("connection failed")) {
                errorMessage = "⚠️ Database connection failed. Please check your MongoDB connection. Your IP address may need to be whitelisted in MongoDB Atlas, or the database server may be temporarily unavailable. Please contact your administrator or try again later."
              }
              
              reject(new Error(errorMessage))
            } catch (e) {
              reject(new Error(`Upload failed with status ${xhr.status}. Please try again.`))
            }
          }
        })

        xhr.addEventListener('error', () => {
          reject(new Error("Network error occurred. Please check your internet connection and try again."))
        })

        xhr.addEventListener('abort', () => {
          reject(new Error("Upload was cancelled"))
        })

        xhr.addEventListener('timeout', () => {
          reject(new Error("Upload timeout. The file may be too large or your connection is slow. Please try again."))
        })

        xhr.open('POST', '/api/training')
        xhr.send(formData)
      })

      if (!response.success && response.error) {
        throw new Error(response.error)
      }

      setUploadProgress(100)
      toast.success(response.message || L("Training created successfully", "ስልጠናው በተሳካ ሁኔታ ተፈጥሯል።"))
      
      // Small delay to show 100% progress
      await new Promise(resolve => setTimeout(resolve, 300))
      
      setIsCreating(false)
      setNewTraining({ title: "", description: "", type: "video" })
      setSelectedFile(null)
      await fetchTrainings()
    } catch (error: any) {
      // Show detailed error message
      let errorMessage = error.message || L("Failed to create training", "ስልጠናን መፍጠር አልተሳካም።")
      
      // Check if it's a database error
      if (errorMessage.includes("Database") || errorMessage.includes("MongoDB") || errorMessage.includes("connection failed")) {
        errorMessage = "⚠️ Database connection failed. Please check your MongoDB connection. The server may be restarting or your IP address may need to be whitelisted in MongoDB Atlas. Please contact your administrator."
      }
      
      // Show informative error with actionable message
      toast.error(errorMessage, {
        duration: 8000, // Show for 8 seconds for database errors
      })
      console.error("Training upload error:", error)
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  // Delete training with better error handling
  const deleteTraining = async (id: string) => {
    try {
      const response = await fetch(`/api/training/${id}`, {
        method: "DELETE",
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        const errorMessage = data.error || data.message || L("Failed to delete training", "ስልጠናን መሰረዝ አልተሳካም።")
        throw new Error(errorMessage)
      }
      
      toast.success(data.message || L("Training deleted successfully", "ስልጠናው በተሳካ ሁኔታ ተሰርዟል።"))
      await fetchTrainings()
    } catch (error: any) {
      const errorMessage = error.message || L("Failed to delete training. Please try again.", "ስልጠናን መሰረዝ አልተሳካም። እባክዎን ደግመው ይሞክሩ።")
      toast.error(errorMessage, {
        duration: 5000,
      })
      console.error("Training deletion error:", error)
    }
  }

  // Filter and sort trainings
  // Ensure trainings is always an array
  const trainingsArray = Array.isArray(trainings) ? trainings : []
  const filteredTrainings = trainingsArray
    .filter(
      (training) =>
        training?.title?.toLowerCase().includes(search.toLowerCase()) &&
        (typeFilter === "all" || training?.type === typeFilter),
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "title":
          return (a.title || "").localeCompare(b.title || "")
        case "status":
          return (a.uploadStatus || "").localeCompare(b.uploadStatus || "")
        case "progress":
          return (b.uploadProgress || 0) - (a.uploadProgress || 0)
        default:
          return 0
      }
    })

  // Get icon by type
  const getIcon = (type: string) => {
    switch (type) {
      case "video":
        return <FileVideo className="w-5 h-5" />
      case "pdf":
        return <FilePdf className="w-5 h-5" />
      case "audio":
        return <FileAudio className="w-5 h-5" />
      case "text":
        return <FileText className="w-5 h-5" />
      default:
        return null
    }
  }

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="success" className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> {L("Completed", "ተጠናቋል")}
          </Badge>
        )
      case "uploading":
        return (
          <Badge variant="warning" className="flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" /> {L("Uploading", "በመጫን ላይ")}
          </Badge>
        )
      case "failed":
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="w-3 h-3" /> {L("Failed", "አልተሳካም")}
          </Badge>
        )
      case "pending":
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Clock className="w-3 h-3" /> {L("Pending", "በመጠባበቅ ላይ")}
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {L("Unknown", "ያልታወቀ")}
          </Badge>
        )
    }
  }

  // Download handler
  const handleDownload = (fileUrl: string, fileName: string) => {
    const link = document.createElement("a")
    link.href = fileUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">
            {L("Training Management", "የስልጠና አስተዳደር")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isCustomer
              ? L("View training materials", "የስልጠና ቁሳቁሶችን ይመልከቱ")
              : L("Create and manage training materials", "የስልጠና ቁሳቁሶችን ይፍጠሩና ያስተዳድሩ")}
          </p>
        </div>
        {!isCustomer && (
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="w-4 h-4 mr-2" />
                {L("Create Training", "ስልጠና ይፍጠሩ")}
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl bg-[#662b9e] border-2 border-[#932b9e] text-white">
            <DialogHeader>
              <DialogTitle className="text-white">
                {L("Create New Training", "አዲስ ስልጠና ይፍጠሩ")}
              </DialogTitle>
              <DialogDescription className="text-white/80">
                {L("Fill in the training details and upload your content", "የስልጠናውን ዝርዝር ይሙሉ እና ይዘቱን ያስገቡ")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-white">
                    {L("Title", "ርዕስ")} <span className="text-red-400">*</span>
                    {newTraining.title.trim().length > 0 && (
                      <span className="text-xs text-white/70 ml-2">
                        ({newTraining.title.trim().length}/200)
                      </span>
                    )}
                  </Label>
                  <Input
                    id="title"
                    placeholder={L("Enter training title", "የስልጠና ርዕስ ያስገቡ")}
                    value={newTraining.title}
                    onChange={(e) => setNewTraining((prev) => ({ ...prev, title: e.target.value }))}
                    className={`bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white ${
                      newTraining.title.trim().length > 200 ? 'border-red-500' : ''
                    }`}
                    maxLength={200}
                  />
                  {newTraining.title.trim().length > 200 && (
                    <p className="text-xs text-red-400">Title exceeds 200 characters</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-white">
                    {L("Description", "መግለጫ")} <span className="text-red-400">*</span>
                    {newTraining.description.trim().length > 0 && (
                      <span className="text-xs text-white/70 ml-2">
                        ({newTraining.description.trim().length}/2000)
                      </span>
                    )}
                  </Label>
                  <Textarea
                    id="description"
                    placeholder={L("Enter training description", "የስልጠናውን መግለጫ ያስገቡ")}
                    value={newTraining.description}
                    onChange={(e) => setNewTraining((prev) => ({ ...prev, description: e.target.value }))}
                    className={`min-h-[100px] bg-[#662b9e] border-[#932b9e] text-white placeholder:text-white ${
                      newTraining.description.trim().length > 2000 ? 'border-red-500' : ''
                    }`}
                    maxLength={2000}
                  />
                  {newTraining.description.trim().length > 2000 && (
                    <p className="text-xs text-red-400">Description exceeds 2000 characters</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Type</Label>

                  <Select
                    value={newTraining.type}
                    onValueChange={(value: "video" | "pdf" | "audio" | "text") =>
                      setNewTraining((prev) => ({ ...prev, type: value }))
                    }
                  >
                    <SelectTrigger className="bg-[#662b9e] border-[#932b9e] text-white">
                      <SelectValue placeholder={L("Select type", "ዓይነት ይምረጡ")} />
                    </SelectTrigger>
                    <SelectContent className="bg-[#932b9e] border-[#662b9e] text-white">
                      <SelectItem value="video" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                        {L("Video", "ቪዲዮ")}
                      </SelectItem>
                      <SelectItem value="pdf" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                        {L("PDF", "PDF")}
                      </SelectItem>
                      <SelectItem value="audio" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                        {L("Audio", "ኦዲዮ")}
                      </SelectItem>
                      <SelectItem value="text" className="text-white hover:bg-[#662b9e] focus:bg-[#662b9e]">
                        {L("Text", "ጽሑፍ")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                    <Label className="text-white">{L("Upload File", "ፋይል ይጫኑ")}</Label>
                  <div className="flex items-center gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById("file-upload")?.click()}
                      disabled={isUploading}
                      className="bg-[#662b9e] border-[#932b9e] text-white hover:bg-[#932b9e]"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Choose File
                    </Button>
                    <input
                      id="file-upload"
                      type="file"
                      onChange={handleFileSelect}
                      accept="video/*,audio/*,.pdf,.txt,.md"
                      className="hidden"
                      disabled={isUploading}
                    />
                    {selectedFile && (
                      <div className="flex-1 flex items-center gap-2">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-white/70">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedFile(null)
                            const input = document.getElementById("file-upload") as HTMLInputElement
                            if (input) input.value = ""
                          }}
                          className="text-white hover:text-white/80 hover:bg-[#932b9e]"
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-white/70 mt-2">
                    Supported formats: Video (MP4, WebM), Audio (MP3, WAV), PDF, Text (TXT, MD). Max size: 100MB
                  </p>
                </div>
              </div>
              {isUploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="w-full" />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-[#932b9e]">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreating(false)
                  setNewTraining({ title: "", description: "", type: "video" })
                  setSelectedFile(null)
                }}
                disabled={isUploading}
                className="border-[#932b9e] text-white hover:bg-[#932b9e]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isUploading || !newTraining.title.trim() || !newTraining.description.trim() || !selectedFile}
                className="bg-[#932b9e] hover:bg-[#7a1f7a] text-white"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Create Training
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
          <CardTitle>{L("Search and Filter", "ፍለጋ እና ማጣሪያ")}</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("grid")}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("list")}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="search">{L("Search", "ፍለጋ")}</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder={L("Search trainings...", "ስልጠናዎችን ይፈልጉ...")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-[200px]">
              <Label>{L("Type", "ዓይነት")}</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder={L("Select type", "ዓይነት ይምረጡ")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{L("All Types", "ሁሉም ዓይነቶች")}</SelectItem>
                  <SelectItem value="video">{L("Video", "ቪዲዮ")}</SelectItem>
                  <SelectItem value="pdf">{L("PDF", "PDF")}</SelectItem>
                  <SelectItem value="audio">{L("Audio", "ኦዲዮ")}</SelectItem>
                  <SelectItem value="text">{L("Text", "ጽሑፍ")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-[200px]">
              <Label>{L("Sort By", "መለያየት በ")}</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue placeholder={L("Sort by", "በምን መለያየት")}/>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="title">{L("Title", "ርዕስ")}</SelectItem>
                  <SelectItem value="status">{L("Status", "ሁኔታ")}</SelectItem>
                  <SelectItem value="progress">{L("Progress", "ትራንስፎርም እድገት")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {viewMode === "grid" ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {filteredTrainings.map((training) => (
              <motion.div
                key={training._id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group"
              >
                <Card className="overflow-hidden transition-all duration-200 hover:shadow-lg">
                  <CardHeader className="space-y-4">
                      <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-2 bg-secondary rounded-lg">{getIcon(training.type)}</div>
                        {getStatusBadge(training.uploadStatus)}
                      </div>
                      {!isCustomer && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{L("Are you sure?", "እርግጠኛ ዎት ነዎት?")}</AlertDialogTitle>
                            <AlertDialogDescription>
                              {L(
                                "This action cannot be undone. This will permanently delete the training material and remove all associated data.",
                                "ይህ እርምጃ አይቀለበስም። የስልጠናው መጽሐፍትና የተያያዙ መረጃዎች በፍጹም ይሰረዛሉ።",
                              )}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{L("Cancel", "ተወው")}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteTraining(training._id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              {L("Delete", "ሰርዝ")}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      )}
                    </div>
                    <div className="space-y-1">
                      <CardTitle className="flex items-center justify-between">
                        <span>{training.title}</span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center space-x-1">
                                <span className="text-sm font-normal">{training.type}</span>
                                <span className="text-sm font-normal">•</span>
                                <span className="text-sm font-normal">{training.uploadProgress}%</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Type: {training.type}</p>
                              <p>Status: {training.uploadStatus}</p>
                              <p>Progress: {training.uploadProgress}%</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </CardTitle>
                      <CardDescription className="line-clamp-2">{training.description}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {training.uploadStatus === "uploading" && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Uploading...</span>
                          <span className="text-muted-foreground">{training.uploadProgress}%</span>
                        </div>
                        <Progress value={training.uploadProgress} className="w-full" />
                      </div>
                    )}
                  </CardContent>
                  <CardFooter>
                    <div className="w-full flex justify-between">
                      <Button
                        className="flex-1 mr-2"
                        onClick={() => setSelectedTraining(training)}
                        disabled={training.uploadStatus !== "completed"}
                      >
                        View Content
                      </Button>
                      {(training.type === "pdf" || training.type === "audio") && training.fileUrl && (
                        <Button
                          variant="outline"
                          onClick={() => handleDownload(training.fileUrl!, `${training.title}.${training.type}`)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTrainings.map((training) => (
                  <TableRow key={training._id}>
                    <TableCell>{getIcon(training.type)}</TableCell>
                    <TableCell className="font-medium">{training.title}</TableCell>
                    <TableCell className="max-w-[300px] truncate">{training.description}</TableCell>
                    <TableCell>{getStatusBadge(training.uploadStatus)}</TableCell>
                    <TableCell>
                      <Progress value={training.uploadProgress} className="w-full" />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedTraining(training)}
                          disabled={training.uploadStatus !== "completed"}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                        {(training.type === "pdf" || training.type === "audio") && training.fileUrl && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDownload(training.fileUrl!, `${training.title}.${training.type}`)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                        {!isCustomer && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete the training material and
                                  remove all associated data.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteTraining(training._id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </AnimatePresence>

      <Dialog open={!!selectedTraining} onOpenChange={() => setSelectedTraining(null)}>
        <DialogContent className="max-w-4xl bg-[#662b9e] border-2 border-[#932b9e]">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedTraining?.title || "Training Details"}</DialogTitle>
            <DialogDescription className="text-white/80">{selectedTraining?.description || "View training material details"}</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="preview" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
            </TabsList>
            <TabsContent value="preview">
              {selectedTraining?.type === "video" && selectedTraining.fileUrl && (
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <ReactPlayer
                    ref={playerRef}
                    url={selectedTraining.fileUrl}
                    width="100%"
                    height="100%"
                    playing={isPlaying}
                    muted={isMuted}
                    controls
                    config={{
                      file: {
                        attributes: {
                          controlsList: "nodownload",
                        },
                      },
                    }}
                  />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2">
                    <Button size="icon" variant="secondary" onClick={() => setIsPlaying(!isPlaying)}>
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="secondary" onClick={() => setIsMuted(!isMuted)}>
                      {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={() => {
                        const element = document.documentElement
                        if (element.requestFullscreen) {
                          element.requestFullscreen()
                        }
                      }}
                    >
                      <Maximize2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              {selectedTraining?.type === "pdf" && selectedTraining.fileUrl && (
                <iframe
                  src={selectedTraining.fileUrl}
                  className="w-full h-[600px] border rounded-lg"
                  title={selectedTraining.title}
                />
              )}
              {selectedTraining?.type === "audio" && selectedTraining.fileUrl && (
                <audio controls className="w-full">
                  <source src={selectedTraining.fileUrl} type="audio/mpeg" />
                  Your browser does not support the audio element.
                </audio>
              )}
              {selectedTraining?.type === "text" && selectedTraining.fileUrl && (
                <div className="max-h-[600px] overflow-y-auto p-4 border rounded-lg">
                  <pre className="whitespace-pre-wrap">{selectedTraining.fileUrl}</pre>
                </div>
              )}
            </TabsContent>
            <TabsContent value="details">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type</Label>
                    <div className="flex items-center gap-2 mt-1">
                      {getIcon(selectedTraining?.type || "")}
                      <span className="capitalize">{selectedTraining?.type}</span>
                    </div>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <div className="mt-1">{getStatusBadge(selectedTraining?.uploadStatus || "")}</div>
                  </div>
                  <div>
                    <Label>Upload Progress</Label>
                    <Progress value={selectedTraining?.uploadProgress} className="mt-2" />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <p className="mt-1 text-muted-foreground">{selectedTraining?.description}</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}

