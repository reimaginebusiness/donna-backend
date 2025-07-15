import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCashEntrySchema, insertTransactionSchema, insertCreditEntrySchema, type InsertCashEntry, type InsertTransaction, type InsertCreditEntry, type CashEntry, type Transaction, type CreditEntry, type InventoryItem } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { CalendarIcon, Download, Trash2, Filter, FileText } from "lucide-react";

export function DailyEntries() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dailyEntriesType, setDailyEntriesType] = useState("financial");
  const [financialEntriesType, setFinancialEntriesType] = useState("non-gst");
  const [entryType, setEntryType] = useState("inflow"); // "inflow", "outflow", "credit"
  
  // Recent entries filtering state
  const [filterStartDate, setFilterStartDate] = useState<Date>();
  const [filterEndDate, setFilterEndDate] = useState<Date>();
  const [showDateFilter, setShowDateFilter] = useState(false);

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const { data: creditEntries = [] } = useQuery<CreditEntry[]>({
    queryKey: ["/api/credit-entries"],
  });

  // Financial Entry Form
  const financialForm = useForm<InsertCashEntry>({
    resolver: zodResolver(insertCashEntrySchema),
    defaultValues: {
      type: "inflow",
      amount: "0",
      category: "",
      description: "",
      paymentMethod: "",
      date: new Date(),
    },
  });

  // Stock Entry Form
  const stockForm = useForm<InsertTransaction>({
    resolver: zodResolver(insertTransactionSchema),
    defaultValues: {
      itemId: undefined,
      type: "in",
      quantity: "0",
      notes: "",
      date: new Date(),
    },
  });

  // Credit Entry Form
  const creditForm = useForm<InsertCreditEntry>({
    resolver: zodResolver(insertCreditEntrySchema),
    defaultValues: {
      creditType: "sale",
      customerSupplier: "",
      amount: "0",
      description: "",
      dueDate: new Date().toISOString().split('T')[0],
      purchaseCategory: undefined,
      stockItemId: undefined,
      quantity: "0",
    },
  });

  // Watch for credit type and purchase category changes
  const creditType = creditForm.watch("creditType");
  const purchaseCategory = creditForm.watch("purchaseCategory");

  // Reset purchase-specific fields when credit type changes
  useEffect(() => {
    if (creditType === "sale") {
      creditForm.setValue("purchaseCategory", undefined);
      creditForm.setValue("stockItemId", undefined);
      creditForm.setValue("quantity", "0");
    }
  }, [creditType]);

  // Reset stock item and quantity when purchase category changes
  useEffect(() => {
    if (purchaseCategory !== "cogs") {
      creditForm.setValue("stockItemId", undefined);
      creditForm.setValue("quantity", "0");
    }
  }, [purchaseCategory]);

  // Update financial form type when entry type changes
  useEffect(() => {
    if (entryType !== "credit") {
      financialForm.setValue("type", entryType);
    }
  }, [entryType]);

  const createCashEntryMutation = useMutation({
    mutationFn: async (data: InsertCashEntry) => {
      const response = await apiRequest("POST", "/api/cash-entries", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      toast({
        title: "Success",
        description: "Financial entry recorded successfully",
      });
      financialForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record financial entry",
        variant: "destructive",
      });
    },
  });

  const createTransactionMutation = useMutation({
    mutationFn: async (data: InsertTransaction) => {
      const response = await apiRequest("POST", "/api/transactions", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({
        title: "Success",
        description: "Stock transaction recorded successfully",
      });
      stockForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record stock transaction",
        variant: "destructive",
      });
    },
  });

  const createCreditEntryMutation = useMutation({
    mutationFn: async (data: InsertCreditEntry) => {
      const response = await apiRequest("POST", "/api/credit-entries", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-entries"] });
      toast({
        title: "Success",
        description: "Credit entry recorded successfully",
      });
      creditForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record credit entry",
        variant: "destructive",
      });
    },
  });

  const onFinancialSubmit = (data: InsertCashEntry) => {
    createCashEntryMutation.mutate(data);
  };

  const onStockSubmit = (data: InsertTransaction) => {
    createTransactionMutation.mutate(data);
  };

  const onCreditSubmit = (data: InsertCreditEntry) => {
    createCreditEntryMutation.mutate(data);
  };

  // Delete mutations
  const deleteCashEntryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/cash-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      toast({
        title: "Success",
        description: "Cash entry deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete cash entry",
        variant: "destructive",
      });
    },
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/transactions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({
        title: "Success",
        description: "Transaction deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete transaction",
        variant: "destructive",
      });
    },
  });

  const deleteCreditEntryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/credit-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-entries"] });
      toast({
        title: "Success",
        description: "Credit entry deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete credit entry",
        variant: "destructive",
      });
    },
  });

  // Delete handlers
  const handleDeleteEntry = async (entry: any) => {
    if (window.confirm("Are you sure you want to delete this entry?")) {
      if (entry.entryType === "financial") {
        deleteCashEntryMutation.mutate(entry.id);
      } else if (entry.entryType === "stock") {
        deleteTransactionMutation.mutate(entry.id);
      } else if (entry.entryType === "credit") {
        deleteCreditEntryMutation.mutate(entry.id);
      }
    }
  };

  // Export functionality
  const handleExport = async () => {
    try {
      const startDate = filterStartDate ? filterStartDate.toISOString() : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = filterEndDate ? filterEndDate.toISOString() : new Date().toISOString();
      
      const params = new URLSearchParams({
        format: "csv",
        startDate: startDate,
        endDate: endDate
      });
      
      // Export based on current tab
      let endpoint = "/api/export/cash-flow";
      let filename = "financial_entries_export.csv";
      
      if (dailyEntriesType === "stock") {
        endpoint = "/api/export/transactions";
        filename = "stock_entries_export.csv";
      }
      
      const response = await fetch(`${endpoint}?${params}`);
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: `${dailyEntriesType === "stock" ? "Stock" : "Financial"} entries exported successfully`
      });
    } catch (error) {
      toast({
        title: "Export Error",
        description: "Failed to export entries",
        variant: "destructive"
      });
    }
  };

  // Combine entries for recent entries table
  const recentEntries = [
    ...cashEntries.slice(0, 5).map(entry => ({
      ...entry,
      entryType: "financial" as const,
      date: entry.date || entry.createdAt,
    })),
    ...transactions.slice(0, 5).map(tx => ({
      ...tx,
      entryType: "stock" as const,
      date: tx.date || tx.createdAt,
    })),
    ...creditEntries.slice(0, 5).map(entry => ({
      ...entry,
      entryType: "credit" as const,
      date: entry.date || entry.createdAt,
    })),
  ].filter(entry => entry.date).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);

  const selectedItem = items.find(item => item.id === stockForm.watch("itemId"));

  // Filter entries based on date range
  const filteredEntries = recentEntries.filter(entry => {
    if (!filterStartDate && !filterEndDate) return true;
    const entryDate = new Date(entry.date);
    
    if (filterStartDate && filterEndDate) {
      const startDate = new Date(filterStartDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(filterEndDate);
      endDate.setHours(23, 59, 59, 999);
      return entryDate >= startDate && entryDate <= endDate;
    } else if (filterStartDate) {
      const startDate = new Date(filterStartDate);
      startDate.setHours(0, 0, 0, 0);
      return entryDate >= startDate;
    } else if (filterEndDate) {
      const endDate = new Date(filterEndDate);
      endDate.setHours(23, 59, 59, 999);
      return entryDate <= endDate;
    }
    return true;
  });

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Daily Entries</h2>
        <p className="text-slate-600">Record your daily financial and inventory transactions</p>
      </div>

      {/* Main Navigation */}
      <div className="flex space-x-1 bg-slate-100 rounded-lg p-1 mb-6">
        <button
          onClick={() => setDailyEntriesType("financial")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            dailyEntriesType === "financial"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          💰 Financial
        </button>
        <button
          onClick={() => setDailyEntriesType("stock")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            dailyEntriesType === "stock"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          📦 Stock
        </button>
      </div>

      <div className="space-y-6">
        {/* Financial Entry Form */}
        {dailyEntriesType === "financial" && (
          <div className="bg-white border rounded-lg p-4 md:p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Financial Entry</h3>
            
            {/* Financial Entries Sub-Navigation */}
            <div className="flex space-x-1 bg-slate-100 rounded-lg p-1 mb-4">
              <button
                onClick={() => setFinancialEntriesType("non-gst")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  financialEntriesType === "non-gst"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                💰 Non-GST
              </button>
              <button
                onClick={() => setFinancialEntriesType("gst")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  financialEntriesType === "gst"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                🧾 GST
              </button>
            </div>

            {/* Entry Type Selection (Inflow/Outflow/Credit) */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Entry Type
              </label>
              <div className="flex space-x-1 bg-slate-100 rounded-lg p-1">
                <button
                  onClick={() => setEntryType("inflow")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    entryType === "inflow"
                      ? "bg-green-100 text-green-800"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  ⬆️ Inflow
                </button>
                <button
                  onClick={() => setEntryType("outflow")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    entryType === "outflow"
                      ? "bg-red-100 text-red-800"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  ⬇️ Outflow
                </button>
                <button
                  onClick={() => setEntryType("credit")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    entryType === "credit"
                      ? "bg-blue-100 text-blue-800"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  🏦 Credit
                </button>
              </div>
            </div>

            {/* Unified Entry Form (Cash & Credit) */}
            <Form {...financialForm}>
              <form onSubmit={financialForm.handleSubmit(entryType === "credit" ? onCreditSubmit : onFinancialSubmit)} className="space-y-4">
                <FormField
                  control={financialForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className="w-full pl-3 text-left font-normal"
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={financialForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entry Type</FormLabel>
                      <Select onValueChange={(value) => {
                        field.onChange(value);
                        setEntryType(value);
                        // Auto-set payment method to None for credit
                        if (value === "credit") {
                          financialForm.setValue("paymentMethod", "None");
                        }
                      }} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select entry type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="inflow">Cash Inflow</SelectItem>
                          <SelectItem value="outflow">Cash Outflow</SelectItem>
                          <SelectItem value="credit">Credit</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {entryType === "credit" && (
                  <FormField
                    control={financialForm.control}
                    name="customerSupplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Credit Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select credit type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="sale">Credit Sale (Customer owes you)</SelectItem>
                            <SelectItem value="purchase">Credit Purchase (You owe supplier)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={creditForm.control}
                    name="customerSupplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Party Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Customer/Supplier name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={creditForm.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Transaction Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className="w-full pl-3 text-left font-normal"
                              >
                                {field.value ? (
                                  format(new Date(field.value), "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value ? new Date(field.value) : undefined}
                              onSelect={(date) => field.onChange(date?.toISOString().split('T')[0])}
                              disabled={(date) =>
                                date > new Date() || date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={creditForm.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={creditForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="What was sold/purchased"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {/* Purchase Category - Only show for purchases */}
                  {creditType === "purchase" && (
                    <FormField
                      control={creditForm.control}
                      name="purchaseCategory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Purchase Category</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select purchase category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cogs">COGS (Cost of Goods Sold)</SelectItem>
                              <SelectItem value="assets">Assets</SelectItem>
                              <SelectItem value="others">Others</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  
                  {/* Stock Item Selection - Only show for COGS purchases */}
                  {creditType === "purchase" && purchaseCategory === "cogs" && (
                    <>
                      <FormField
                        control={creditForm.control}
                        name="stockItemId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stock Item</FormLabel>
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select stock item" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {items.map(item => (
                                  <SelectItem key={item.id} value={item.id.toString()}>
                                    {item.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={creditForm.control}
                        name="quantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="0"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                  
                  <FormField
                    control={creditForm.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due Date</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            value={typeof field.value === 'string' ? field.value : field.value?.toISOString().split('T')[0] || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit"
                    className="w-full"
                    disabled={createCreditEntryMutation.isPending}
                  >
                    {createCreditEntryMutation.isPending ? "Recording..." : "Record Credit Entry"}
                  </Button>
                </form>
              </Form>
            ) : (
              <Form {...financialForm}>
                <form onSubmit={financialForm.handleSubmit(onFinancialSubmit)} className="space-y-4">
                  <FormField
                    control={financialForm.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Entry Type</FormLabel>
                        <Select onValueChange={field.onChange} value={entryType}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select entry type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="inflow">Cash Inflow</SelectItem>
                            <SelectItem value="outflow">Cash Outflow</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={financialForm.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className="w-full pl-3 text-left font-normal"
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date > new Date() || date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={financialForm.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount (₹)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={financialForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Sales">Sales</SelectItem>
                            <SelectItem value="COGS/COS">COGS/COS</SelectItem>
                            <SelectItem value="Expenses">Expenses</SelectItem>
                            <SelectItem value="Assets">Assets</SelectItem>
                            <SelectItem value="Others">Others</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={financialForm.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Method</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Cash">Cash</SelectItem>
                            <SelectItem value="UPI/Bank">UPI/Bank</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={financialForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter description..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={createCashEntryMutation.isPending}
                  >
                    {createCashEntryMutation.isPending ? "Recording..." : "Record Entry"}
                  </Button>
                </form>
              </Form>
            )}
            

          </div>
        )}

        {/* Stock Entry Form */}
        {dailyEntriesType === "stock" && (
          <div className="bg-white border rounded-lg p-4 md:p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Stock Entry</h3>
            <Form {...stockForm}>
              <form onSubmit={stockForm.handleSubmit(onStockSubmit)} className="space-y-4">
                <FormField
                  control={stockForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className="w-full pl-3 text-left font-normal"
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stockForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transaction Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select transaction type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="in">Stock In</SelectItem>
                          <SelectItem value="out">Stock Out</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stockForm.control}
                  name="itemId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {items.map(item => (
                            <SelectItem key={item.id} value={item.id.toString()}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stockForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {selectedItem && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Current Stock</label>
                    <Input
                      value={`${selectedItem.currentStock} ${selectedItem.unit}`}
                    readOnly
                    className="bg-slate-50 text-slate-500"
                  />
                  </div>
                )}
                <FormField
                  control={stockForm.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Enter notes..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={createTransactionMutation.isPending}
                >
                  {createTransactionMutation.isPending ? "Recording..." : "Record Transaction"}
                </Button>
              </form>
            </Form>
            

          </div>
        )}

        {/* Recent Entries */}
        <div className="bg-white border rounded-lg p-4 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
            <h3 className="text-lg font-semibold text-slate-900">Recent Entries</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDateFilter(!showDateFilter)}
                className="flex-1 sm:flex-none"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filter by Date
              </Button>
              {(filterStartDate || filterEndDate) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFilterStartDate(undefined);
                    setFilterEndDate(undefined);
                  }}
                  className="flex-1 sm:flex-none"
                >
                  Clear Filter
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200 flex-1 sm:flex-none"
              >
                <FileText className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
          
          {showDateFilter && (
            <div className="mb-4 p-3 bg-slate-50 rounded-lg">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Filter by Date Range
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    From Date
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {filterStartDate ? format(filterStartDate, "PPP") : "Select start date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start" side="bottom" sideOffset={4}>
                      <Calendar
                        mode="single"
                        selected={filterStartDate}
                        onSelect={setFilterStartDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    To Date
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {filterEndDate ? format(filterEndDate, "PPP") : "Select end date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start" side="bottom" sideOffset={4}>
                      <Calendar
                        mode="single"
                        selected={filterEndDate}
                        onSelect={setFilterEndDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          )}
          
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      {(filterStartDate || filterEndDate)
                        ? "No entries found for the selected date range."
                        : "No entries yet. Start by recording your first transaction above."
                      }
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {format(new Date(entry.date), "MMM dd, yyyy")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className={
                          entry.entryType === "financial" 
                            ? (entry as any).type === "inflow" 
                              ? "bg-green-100 text-green-800" 
                              : "bg-red-100 text-red-800"
                            : entry.entryType === "credit"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-blue-100 text-blue-800"
                        }>
                          {entry.entryType === "financial" 
                            ? (entry as any).type === "inflow" ? "Cash Inflow" : "Cash Outflow"
                            : entry.entryType === "credit"
                              ? `Credit ${(entry as any).type === "sale" ? "Sale" : "Purchase"}`
                              : `Stock ${(entry as any).type === "in" ? "In" : "Out"}`
                          }
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {entry.entryType === "financial" 
                          ? (entry as any).description || (entry as any).category
                          : entry.entryType === "credit"
                            ? (entry as any).description || (entry as any).category
                            : `${(entry as any).notes || "Stock transaction"} - ${(entry as any).quantity} units`
                        }
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {entry.entryType === "financial" || entry.entryType === "credit"
                          ? formatCurrency((entry as any).amount)
                          : "-"
                        }
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteEntry(entry)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            {filteredEntries.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                {(filterStartDate || filterEndDate)
                  ? "No entries found for the selected date range."
                  : "No entries yet. Start by recording your first transaction above."
                }
              </div>
            ) : (
              filteredEntries.map((entry, index) => (
                <div key={index} className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className={
                        entry.entryType === "financial" 
                          ? (entry as any).type === "inflow" 
                            ? "bg-green-100 text-green-800" 
                            : "bg-red-100 text-red-800"
                          : entry.entryType === "credit"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-blue-100 text-blue-800"
                      }>
                        {entry.entryType === "financial" 
                          ? (entry as any).type === "inflow" ? "Cash Inflow" : "Cash Outflow"
                          : entry.entryType === "credit"
                            ? `Credit ${(entry as any).type === "sale" ? "Sale" : "Purchase"}`
                            : `Stock ${(entry as any).type === "in" ? "In" : "Out"}`
                        }
                      </Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteEntry(entry)}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="text-sm text-slate-900 mb-1">
                    {entry.entryType === "financial" 
                      ? (entry as any).description || (entry as any).category
                      : entry.entryType === "credit"
                        ? (entry as any).description || (entry as any).category
                        : `${(entry as any).notes || "Stock transaction"} - ${(entry as any).quantity} units`
                    }
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>{format(new Date(entry.date), "MMM dd, yyyy")}</span>
                    <span className="font-medium">
                      {entry.entryType === "financial" || entry.entryType === "credit"
                        ? formatCurrency((entry as any).amount)
                        : "-"
                      }
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
