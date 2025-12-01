"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart, DollarSign, Download, PieChart, RefreshCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts"
import * as XLSX from "xlsx"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { format } from "date-fns"
import { ArrowDown, ArrowUp } from "lucide-react"

type Expense = {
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
  priority: string
  status: string
  createdBy: string
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"]

async function fetchExpenses(): Promise<Expense[]> {
  try {
    const response = await fetch("/api/expense")
    const data = await response.json()
    
    // Check if response is successful and data is an array
    if (!response.ok) {
      console.error("Failed to fetch expenses:", data.error || "Unknown error")
      return []
    }
    
    // Ensure data.data is an array
    if (data.success && Array.isArray(data.data)) {
      return data.data
    }
    
    // Fallback: if data is directly an array
    if (Array.isArray(data)) {
      return data
    }
    
    // If data structure is different, return empty array
    console.warn("Unexpected data structure:", data)
    return []
  } catch (error) {
    console.error("Error fetching expenses:", error)
    return []
  }
}

function exportToExcel(data: Expense[], filename: string) {
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses")
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState("")
  const [filterPriority, setFilterPriority] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [sortBy, setSortBy] = useState("date")
  const [sortOrder, setSortOrder] = useState("desc")
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      try {
        const data = await fetchExpenses()
        // Ensure data is always an array
        const expensesArray = Array.isArray(data) ? data : []
        setExpenses(expensesArray)
        setFilteredExpenses(expensesArray)
      } catch (error) {
        console.error("Error loading expenses:", error)
        setExpenses([])
        setFilteredExpenses([])
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  useEffect(() => {
    // Ensure expenses is always an array
    if (!Array.isArray(expenses)) {
      setFilteredExpenses([])
      return
    }

    let result = expenses

    if (filterCategory) {
      result = result.filter((expense) => expense.category === filterCategory)
    }
    if (filterPriority) {
      result = result.filter((expense) => expense.priority === filterPriority)
    }
    if (filterStatus) {
      result = result.filter((expense) => expense.status === filterStatus)
    }
    if (searchTerm) {
      result = result.filter(
        (expense) =>
          expense.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          expense.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    result.sort((a, b) => {
      if (a[sortBy] < b[sortBy]) return sortOrder === "asc" ? -1 : 1
      if (a[sortBy] > b[sortBy]) return sortOrder === "asc" ? 1 : -1
      return 0
    })

    setFilteredExpenses(result)
  }, [expenses, filterCategory, filterPriority, filterStatus, searchTerm, sortBy, sortOrder])

  const handleExport = () => {
    exportToExcel(filteredExpenses, "expenses_report")
  }

  // Ensure filteredExpenses is always an array before using array methods
  const safeFilteredExpenses = Array.isArray(filteredExpenses) ? filteredExpenses : []
  
  const totalExpenses = safeFilteredExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const averageExpense = safeFilteredExpenses.length > 0 ? totalExpenses / safeFilteredExpenses.length : 0
  const highPriorityCount = safeFilteredExpenses.filter((expense) => expense.priority === "High").length
  const recurringCount = safeFilteredExpenses.filter((expense) => expense.recurring).length

  const categoryData = safeFilteredExpenses.reduce(
    (acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount
      return acc
    },
    {} as Record<string, number>,
  )

  const pieChartData = Object.entries(categoryData).map(([name, value]) => ({ name, value }))

  const columns = [
    { accessorKey: "title", header: "Title" },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("amount"))
        const formatted = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "ETB",
        }).format(amount)
        return <div className="text-right font-medium">{formatted}</div>
      },
    },
    { accessorKey: "category", header: "Category" },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => format(new Date(row.getValue("date")), "PP"),
    },
    {
      accessorKey: "priority",
      header: "Priority",
      cell: ({ row }) => {
        const priority = row.getValue("priority") as string
        return (
          <Badge variant={priority === "High" ? "destructive" : priority === "Medium" ? "default" : "secondary"}>
            {priority}
          </Badge>
        )
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return <Badge variant={status === "Paid" ? "success" : "warning"}>{status}</Badge>
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const expense = row.original
        return (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <BarChart className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Expense Details</DialogTitle>
                <DialogDescription>Full details for expense {expense.title}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Title:</span>
                  <span className="col-span-3">{expense.title}</span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Description:</span>
                  <span className="col-span-3">{expense.description}</span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Amount:</span>
                  <span className="col-span-3">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "ETB",
                    }).format(expense.amount)}
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Category:</span>
                  <span className="col-span-3">{expense.category}</span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Date:</span>
                  <span className="col-span-3">{format(new Date(expense.date), "PP")}</span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Tags:</span>
                  <span className="col-span-3">{expense.tags.join(", ")}</span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Recurring:</span>
                  <span className="col-span-3">{expense.recurring ? "Yes" : "No"}</span>
                </div>
                {expense.recurring && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <span className="font-bold">Frequency:</span>
                    <span className="col-span-3">{expense.frequency}</span>
                  </div>
                )}
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Priority:</span>
                  <span className="col-span-3">
                    <Badge
                      variant={
                        expense.priority === "High"
                          ? "destructive"
                          : expense.priority === "Medium"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {expense.priority}
                    </Badge>
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Status:</span>
                  <span className="col-span-3">
                    <Badge variant={expense.status === "Paid" ? "success" : "warning"}>{expense.status}</Badge>
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold">Notes:</span>
                  <span className="col-span-3">{expense.notes}</span>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )
      },
    },
  ]

  if (isLoading) {
    return (
      <div className="flex-col md:flex">
        <div className="flex-1 space-y-4 p-8 pt-6">
          <Skeleton className="w-[250px] h-[36px]" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-[125px] w-full" />
            ))}
          </div>
          <Skeleton className="h-[350px] w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex-col md:flex">
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Expenses Dashboard</h2>
          <div className="flex items-center space-x-2">
            <Button onClick={handleExport} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export to Excel
            </Button>
          </div>
        </div>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "ETB",
                    }).format(totalExpenses)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Expense</CardTitle>
                  <BarChart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "ETB",
                    }).format(averageExpense)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">High Priority Expenses</CardTitle>
                  <PieChart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{highPriorityCount}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Recurring Expenses</CardTitle>
                  <RefreshCcw className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{recurringCount}</div>
                </CardContent>
              </Card>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              <Card className="col-span-4">
                <CardHeader>
                  <CardTitle>Expense Overview</CardTitle>
                </CardHeader>
                <CardContent className="pl-2">
                  <div className="h-[350px] rounded-xl bg-gradient-to-b from-slate-900/80 via-slate-800/80 to-slate-900/80 px-2 py-2">
                    <ResponsiveContainer width="100%" height="100%">
                      {pieChartData.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-slate-300 text-sm">
                          No expense data to display.
                        </div>
                      ) : (
                        <RechartsBarChart data={pieChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis
                            dataKey="name"
                            tick={{ fill: "#e5e7eb", fontSize: 12 }}
                            tickLine={{ stroke: "#4b5563" }}
                            axisLine={{ stroke: "#4b5563" }}
                          />
                          <YAxis
                            tick={{ fill: "#e5e7eb", fontSize: 12 }}
                            tickLine={{ stroke: "#4b5563" }}
                            axisLine={{ stroke: "#4b5563" }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#020617",
                              border: "1px solid #1e293b",
                              color: "#e5e7eb",
                            }}
                          />
                          <Legend wrapperStyle={{ color: "#e5e7eb" }} />
                          <Bar dataKey="value">
                            {pieChartData.map((entry, index) => (
                              <Cell
                                key={`bar-cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Bar>
                        </RechartsBarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
              <Card className="col-span-3">
                <CardHeader>
                  <CardTitle>Expense Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[350px] rounded-xl bg-gradient-to-b from-slate-900/80 via-slate-800/80 to-slate-900/80 px-2 py-2">
                    <ResponsiveContainer width="100%" height="100%">
                      {pieChartData.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-slate-300 text-sm">
                          No categories to display.
                        </div>
                      ) : (
                        <RechartsPieChart>
                          <Pie
                            data={pieChartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={110}
                            dataKey="value"
                          >
                            {pieChartData.map((entry, index) => (
                              <Cell
                                key={`pie-cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#020617",
                              border: "1px solid #1e293b",
                              color: "#e5e7eb",
                            }}
                          />
                          <Legend wrapperStyle={{ color: "#e5e7eb" }} />
                        </RechartsPieChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value="analytics" className="space-y-4">
            <div className="flex flex-col space-y-4 md:flex-row md:space-x-4 md:space-y-0">
              <div className="flex-1 space-y-4">
                <div className="flex items-center space-x-2">
                  <Input
                    placeholder="Search expenses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {Array.isArray(expenses) && Array.from(new Set(expenses.map((e) => e.category))).map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="amount">Amount</SelectItem>
                    <SelectItem value="title">Title</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                >
                  {sortOrder === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columns.map((column) => (
                      <TableHead key={column.accessorKey || column.id}>{column.header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.isArray(filteredExpenses) && filteredExpenses.length > 0 ? (
                    filteredExpenses.map((expense) => (
                      <TableRow key={expense._id}>
                        {columns.map((column) => (
                          <TableCell key={`${expense._id}-${column.accessorKey || column.id}`}>
                            {column.cell
                              ? column.cell({
                                  row: { getValue: (key) => expense[key as keyof Expense], original: expense },
                                })
                              : expense[column.accessorKey as keyof Expense]}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="text-center text-muted-foreground">
                        No expenses found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}




