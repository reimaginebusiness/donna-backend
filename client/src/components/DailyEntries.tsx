import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCashEntrySchema, insertTransactionSchema, type InsertCashEntry, type InsertTransaction, type CashEntry, type Transaction, type InventoryItem } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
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

export function DailyEntries() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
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
    },
  });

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

  const onFinancialSubmit = (data: InsertCashEntry) => {
    createCashEntryMutation.mutate(data);
  };

  const onStockSubmit = (data: InsertTransaction) => {
    createTransactionMutation.mutate(data);
  };

  // Combine entries for recent entries table
  const recentEntries = [
    ...cashEntries.slice(0, 5).map(entry => ({
      ...entry,
      entryType: "financial" as const,
      date: entry.date,
    })),
    ...transactions.slice(0, 5).map(tx => ({
      ...tx,
      entryType: "stock" as const,
      date: tx.createdAt,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);

  const selectedItem = items.find(item => item.id === stockForm.watch("itemId"));

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Daily Entries</h2>
        <p className="text-slate-600">Record your daily financial and inventory transactions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Entry Form */}
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Financial Entry</h3>
          <Form {...financialForm}>
            <form onSubmit={financialForm.handleSubmit(onFinancialSubmit)} className="space-y-4">
              <FormField
                control={financialForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Entry Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                        <SelectItem value="Sales Revenue">Sales Revenue</SelectItem>
                        <SelectItem value="Equipment Purchase">Equipment Purchase</SelectItem>
                        <SelectItem value="Operating Expenses">Operating Expenses</SelectItem>
                        <SelectItem value="Marketing">Marketing</SelectItem>
                        <SelectItem value="Utilities">Utilities</SelectItem>
                        <SelectItem value="Rent">Rent</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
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
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="Credit Card">Credit Card</SelectItem>
                        <SelectItem value="Check">Check</SelectItem>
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
        </div>

        {/* Stock Entry Form */}
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Stock Entry</h3>
          <Form {...stockForm}>
            <form onSubmit={stockForm.handleSubmit(onStockSubmit)} className="space-y-4">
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
      </div>

      {/* Recent Entries */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Entries</h3>
        <div className="bg-white border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {recentEntries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                      No entries yet. Start by recording your first transaction above.
                    </td>
                  </tr>
                ) : (
                  recentEntries.map((entry, index) => (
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
                            : "bg-blue-100 text-blue-800"
                        }>
                          {entry.entryType === "financial" 
                            ? (entry as any).type === "inflow" ? "Cash Inflow" : "Cash Outflow"
                            : `Stock ${(entry as any).type === "in" ? "In" : "Out"}`
                          }
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {entry.entryType === "financial" 
                          ? (entry as any).description || (entry as any).category
                          : `${(entry as any).notes || "Stock transaction"} - ${(entry as any).quantity} units`
                        }
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {entry.entryType === "financial" 
                          ? formatCurrency((entry as any).amount)
                          : "-"
                        }
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
