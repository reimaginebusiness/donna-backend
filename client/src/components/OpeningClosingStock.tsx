import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Download, TrendingUp, TrendingDown, Package } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { InventoryItem, Transaction } from "@shared/schema";

interface StockMovement {
  itemId: number;
  itemName: string;
  category: string;
  unit: string;
  openingStock: number;
  stockIn: number;
  stockOut: number;
  closingStock: number;
  unitPrice: number;
  openingValue: number;
  closingValue: number;
  netMovement: number;
}

export function OpeningClosingStock() {
  const [startDate, setStartDate] = useState<Date>(() => {
    // Set to June 1, 2025 to match the transaction dates
    const date = new Date('2025-06-01');
    return date;
  });
  
  const [endDate, setEndDate] = useState<Date>(() => {
    // Set to July 31, 2025 to include all transactions
    const date = new Date('2025-07-31');
    return date;
  });

  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: allTransactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  // Calculate stock movements for the selected date range
  const calculateStockMovements = (): StockMovement[] => {
    const movements: StockMovement[] = [];

    items.forEach(item => {
      // Get transactions for this item within date range
      const itemTransactions = allTransactions.filter(t => {
        if (t.itemId !== item.id) return false;
        // Parse the date properly (transactions are from June 2025, stored as strings)
        const transactionDate = new Date(t.date || t.createdAt || '');
        // Add debugging for date issues
        const isValidDate = !isNaN(transactionDate.getTime());
        return isValidDate && transactionDate >= startDate && transactionDate <= endDate;
      });

      // Get transactions before start date for opening stock calculation
      const beforeStartTransactions = allTransactions.filter(t => {
        if (t.itemId !== item.id) return false;
        // Parse the date properly
        const transactionDate = new Date(t.date || t.createdAt || '');
        const isValidDate = !isNaN(transactionDate.getTime());
        return isValidDate && transactionDate < startDate;
      });

      // Calculate movements within the selected period
      const periodStockIn = itemTransactions
        .filter(t => t.type === "inbound")
        .reduce((sum, t) => sum + parseFloat(t.quantity.toString()), 0);
      const periodStockOut = itemTransactions
        .filter(t => t.type === "outbound")
        .reduce((sum, t) => sum + parseFloat(t.quantity.toString()), 0);

      // Calculate opening stock based on historical transactions up to start date
      const historicalStockIn = beforeStartTransactions
        .filter(t => t.type === "inbound")
        .reduce((sum, t) => sum + parseFloat(t.quantity.toString()), 0);
      const historicalStockOut = beforeStartTransactions
        .filter(t => t.type === "outbound")
        .reduce((sum, t) => sum + parseFloat(t.quantity.toString()), 0);

      // Opening stock = all stock in before period - all stock out before period
      const openingStock = Math.max(0, historicalStockIn - historicalStockOut);
      
      // Closing stock = opening stock + period movements
      const closingStock = openingStock + periodStockIn - periodStockOut;

      const unitPrice = parseFloat(item.unitPrice.toString());
      const openingValue = openingStock * unitPrice;
      const closingValue = closingStock * unitPrice;
      const netMovement = closingStock - openingStock;

      movements.push({
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        unit: item.unit,
        openingStock: Math.max(0, openingStock), // Ensure non-negative
        stockIn: periodStockIn,
        stockOut: periodStockOut,
        closingStock,
        unitPrice,
        openingValue,
        closingValue,
        netMovement
      });
    });

    return movements.filter(m => m.openingStock > 0 || m.stockIn > 0 || m.stockOut > 0 || m.closingStock > 0);
  };

  const stockMovements = calculateStockMovements();

  // Calculate summary totals
  const totals = stockMovements.reduce(
    (acc, movement) => ({
      openingValue: acc.openingValue + movement.openingValue,
      closingValue: acc.closingValue + movement.closingValue,
      stockInValue: acc.stockInValue + (movement.stockIn * movement.unitPrice),
      stockOutValue: acc.stockOutValue + (movement.stockOut * movement.unitPrice),
    }),
    { openingValue: 0, closingValue: 0, stockInValue: 0, stockOutValue: 0 }
  );

  const exportToCSV = () => {
    setIsExporting(true);
    
    try {
      const csvData = stockMovements.map(movement => ({
        "Item Name": movement.itemName,
        "Category": movement.category,
        "Unit": movement.unit,
        "Opening Stock": movement.openingStock,
        "Stock In": movement.stockIn,
        "Stock Out": movement.stockOut,
        "Closing Stock": movement.closingStock,
        "Unit Price": movement.unitPrice,
        "Opening Value": movement.openingValue.toFixed(2),
        "Closing Value": movement.closingValue.toFixed(2),
        "Net Movement": movement.netMovement,
        "Net Movement Value": (movement.netMovement * movement.unitPrice).toFixed(2)
      }));

      // Add summary row
      const summaryData = [
        {
          "Summary Metric": "Total Opening Value",
          "Value": formatCurrency(totals.openingValue)
        },
        {
          "Summary Metric": "Total Closing Value", 
          "Value": formatCurrency(totals.closingValue)
        },
        {
          "Summary Metric": "Total Stock In Value",
          "Value": formatCurrency(totals.stockInValue)
        },
        {
          "Summary Metric": "Total Stock Out Value",
          "Value": formatCurrency(totals.stockOutValue)
        },
        {
          "Summary Metric": "Net Value Change",
          "Value": formatCurrency(totals.closingValue - totals.openingValue)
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
        "OPENING & CLOSING STOCK REPORT",
        `Period: ${format(startDate, "MMM dd, yyyy")} to ${format(endDate, "MMM dd, yyyy")}`,
        `Generated on: ${new Date().toLocaleString()}`,
        "",
        createCSV(summaryData, "SUMMARY"),
        createCSV(csvData, "DETAILED STOCK MOVEMENTS")
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `opening-closing-stock-${format(startDate, "yyyy-MM-dd")}-to-${format(endDate, "yyyy-MM-dd")}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Successful",
        description: "Opening & closing stock report downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to generate stock report",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-900">Opening & Closing Stock</h3>
          <p className="text-sm text-slate-600">
            Track stock movements from {format(startDate, "MMM dd")} to {format(endDate, "MMM dd, yyyy")}
          </p>
        </div>
        <Button onClick={exportToCSV} disabled={isExporting} className="gap-2 w-full sm:w-auto">
          <Download className="h-4 w-4" />
          {isExporting ? "Generating..." : "Export Report"}
        </Button>
      </div>

      {/* Date Range Selection - Mobile Responsive */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Date Range</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="space-y-2 flex-1">
              <label className="text-sm font-medium">Start Date</label>
              <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-[200px] justify-start text-left font-normal">
                    {startDate ? format(startDate, "MMM dd, yyyy") : <span>Pick start date</span>}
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

            <div className="space-y-2 flex-1">
              <label className="text-sm font-medium">End Date</label>
              <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-[200px] justify-start text-left font-normal">
                    {endDate ? format(endDate, "MMM dd, yyyy") : <span>Pick end date</span>}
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Opening Value</CardTitle>
            <Package className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatCurrency(totals.openingValue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Closing Value</CardTitle>
            <Package className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(totals.closingValue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock In Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatCurrency(totals.stockInValue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Out Value</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(totals.stockOutValue)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stock Movements Table */}
      <Card>
        <CardHeader>
          <CardTitle>Stock Movement Details</CardTitle>
          <CardDescription>
            Opening and closing stock analysis for each item
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Item</th>
                  <th className="text-right p-2">Opening</th>
                  <th className="text-right p-2">Stock In</th>
                  <th className="text-right p-2">Stock Out</th>
                  <th className="text-right p-2">Closing</th>
                  <th className="text-right p-2">Unit Price</th>
                  <th className="text-right p-2">Opening Value</th>
                  <th className="text-right p-2">Closing Value</th>
                  <th className="text-center p-2">Net Change</th>
                </tr>
              </thead>
              <tbody>
                {stockMovements.map((movement) => (
                  <tr key={movement.itemId} className="border-b hover:bg-slate-50">
                    <td className="p-2">
                      <div>
                        <div className="font-medium">{movement.itemName}</div>
                        <Badge variant="outline" className="text-xs">
                          {movement.category}
                        </Badge>
                      </div>
                    </td>
                    <td className="p-2 text-right">
                      {movement.openingStock.toFixed(2)} {movement.unit}
                    </td>
                    <td className="p-2 text-right text-green-600">
                      +{movement.stockIn.toFixed(2)} {movement.unit}
                    </td>
                    <td className="p-2 text-right text-red-600">
                      -{movement.stockOut.toFixed(2)} {movement.unit}
                    </td>
                    <td className="p-2 text-right font-medium">
                      {movement.closingStock.toFixed(2)} {movement.unit}
                    </td>
                    <td className="p-2 text-right">
                      {formatCurrency(movement.unitPrice)}
                    </td>
                    <td className="p-2 text-right">
                      {formatCurrency(movement.openingValue)}
                    </td>
                    <td className="p-2 text-right font-medium">
                      {formatCurrency(movement.closingValue)}
                    </td>
                    <td className="p-2 text-center">
                      <Badge 
                        variant={movement.netMovement >= 0 ? "default" : "destructive"}
                        className={movement.netMovement >= 0 ? "bg-green-100 text-green-800" : ""}
                      >
                        {movement.netMovement >= 0 ? "+" : ""}{movement.netMovement.toFixed(2)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}