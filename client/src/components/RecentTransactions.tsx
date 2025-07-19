import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Download, Plus, Minus } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { InventoryItem, Transaction } from "@shared/schema";

export function RecentTransactions() {
  const [startDate, setStartDate] = useState<Date>(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30); // Last 30 days
    return date;
  });
  
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: allTransactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  // Filter transactions by date range
  const filteredTransactions = allTransactions.filter(transaction => {
    const transactionDate = new Date(transaction.date || transaction.createdAt || '');
    return transactionDate >= startDate && transactionDate <= endDate;
  }).sort((a, b) => {
    const dateA = new Date(a.date || a.createdAt || '');
    const dateB = new Date(b.date || b.createdAt || '');
    return dateB.getTime() - dateA.getTime(); // Most recent first
  });

  const exportToCSV = () => {
    setIsExporting(true);
    
    try {
      const csvData = filteredTransactions.map(transaction => {
        const item = items.find(i => i.id === transaction.itemId);
        const transactionDate = new Date(transaction.date || transaction.createdAt || '');
        return {
          "Date": format(transactionDate, "yyyy-MM-dd"),
          "Item Name": item?.name || 'Unknown Item',
          "Category": item?.category || 'Unknown',
          "Type": transaction.type === 'in' ? 'Stock In' : 'Stock Out',
          "Quantity": transaction.quantity,
          "Unit": item?.unit || 'units',
          "Unit Price": item?.unitPrice || 0,
          "Total Value": (parseFloat(transaction.quantity) * parseFloat(item?.unitPrice || '0')).toFixed(2),
          "Notes": transaction.notes || ''
        };
      });

      // Add summary data
      const summaryData = [
        {
          "Summary Metric": "Total Transactions",
          "Value": filteredTransactions.length.toString()
        },
        {
          "Summary Metric": "Stock In Transactions",
          "Value": filteredTransactions.filter(t => t.type === 'in').length.toString()
        },
        {
          "Summary Metric": "Stock Out Transactions", 
          "Value": filteredTransactions.filter(t => t.type === 'out').length.toString()
        },
        {
          "Summary Metric": "Total Stock In Value",
          "Value": formatCurrency(filteredTransactions
            .filter(t => t.type === 'in')
            .reduce((sum, t) => {
              const item = items.find(i => i.id === t.itemId);
              return sum + (parseFloat(t.quantity) * parseFloat(item?.unitPrice || '0'));
            }, 0))
        },
        {
          "Summary Metric": "Total Stock Out Value",
          "Value": formatCurrency(filteredTransactions
            .filter(t => t.type === 'out')
            .reduce((sum, t) => {
              const item = items.find(i => i.id === t.itemId);
              return sum + (parseFloat(t.quantity) * parseFloat(item?.unitPrice || '0'));
            }, 0))
        },
        {
          "Summary Metric": "Period",
          "Value": `${format(startDate, "MMM dd, yyyy")} to ${format(endDate, "MMM dd, yyyy")}`
        }
      ];

      const createCSV = (data: any[], title: string) => {
        if (data.length === 0) return "";
        const headers = Object.keys(data[0]);
        return [
          title,
          "",
          headers.join(","),
          ...data.map(row => headers.map(header => `"${row[header]}"`).join(",")),
          ""
        ].join("\n");
      };

      const csvContent = [
        "RECENT TRANSACTIONS REPORT",
        `Period: ${format(startDate, "MMM dd, yyyy")} to ${format(endDate, "MMM dd, yyyy")}`,
        `Generated on: ${new Date().toLocaleString()}`,
        "",
        createCSV(summaryData, "SUMMARY"),
        createCSV(csvData, "TRANSACTION DETAILS")
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `recent-transactions-${format(startDate, "yyyy-MM-dd")}-to-${format(endDate, "yyyy-MM-dd")}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Successful",
        description: "Recent transactions report downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to generate transactions report",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Recent Transactions</h3>
          <p className="text-sm text-slate-600">
            Stock movements from {format(startDate, "MMM dd")} to {format(endDate, "MMM dd, yyyy")}
          </p>
        </div>
        <Button onClick={exportToCSV} disabled={isExporting} className="gap-2">
          <Download className="h-4 w-4" />
          {isExporting ? "Generating..." : "Export Report"}
        </Button>
      </div>

      {/* Date Range Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Date Range</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-center">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                    {startDate ? format(startDate, "PPP") : <span>Pick start date</span>}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(date) => {
                      if (date) setStartDate(date);
                      setStartDateOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                    {endDate ? format(endDate, "PPP") : <span>Pick end date</span>}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(date) => {
                      if (date) setEndDate(date);
                      setEndDateOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            {filteredTransactions.length} transactions found in the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                No transactions found in the selected date range.
              </div>
            ) : (
              filteredTransactions.map((transaction) => {
                const item = items.find(i => i.id === transaction.itemId);
                const transactionDate = new Date(transaction.date || transaction.createdAt || '');
                const transactionValue = parseFloat(transaction.quantity) * parseFloat(item?.unitPrice || '0');
                
                return (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50">
                    <div className="flex items-center space-x-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        transaction.type === 'in' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {transaction.type === 'in' ? 
                          <Plus className="h-6 w-6 text-green-600" /> : 
                          <Minus className="h-6 w-6 text-red-600" />
                        }
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-lg">{item?.name || 'Unknown Item'}</p>
                        <p className="text-sm text-slate-500">
                          {transaction.type === 'in' ? 'Stock In' : 'Stock Out'} • {transaction.quantity} {item?.unit || 'units'}
                          {transactionValue > 0 && (
                            <span className="ml-2">• {formatCurrency(transactionValue)}</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400">
                          {format(transactionDate, "MMM dd, yyyy 'at' hh:mm a")}
                        </p>
                        {transaction.notes && (
                          <p className="text-sm text-slate-600 mt-1 bg-slate-50 p-2 rounded">
                            {transaction.notes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant="outline" 
                        className={transaction.type === 'in' ? 'border-green-200 text-green-700 bg-green-50' : 'border-red-200 text-red-700 bg-red-50'}
                      >
                        {transaction.type === 'in' ? 'Stock In' : 'Stock Out'}
                      </Badge>
                      {item?.category && (
                        <p className="text-xs text-slate-500 mt-1">{item.category}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}