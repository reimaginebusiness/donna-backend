import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Package, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { InventoryItem } from "@shared/schema";
import { toast } from "@/hooks/use-toast";

interface ValuationSummary {
  totalValue: number;
  totalItems: number;
  lowStockItems: number;
  overstockItems: number;
  categoryBreakdown: Array<{
    category: string;
    value: number;
    items: number;
    percentage: number;
  }>;
}

export function InventoryValuation() {
  const [isExporting, setIsExporting] = useState(false);

  const { data: items = [], isLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Calculate valuation metrics
  const calculateValuation = (): ValuationSummary => {
    const totalValue = items.reduce((sum, item) => {
      const currentStock = parseFloat(item.currentStock.toString());
      const unitPrice = parseFloat(item.unitPrice.toString());
      return sum + (currentStock * unitPrice);
    }, 0);

    const lowStockItems = items.filter(item => {
      const currentStock = parseFloat(item.currentStock.toString());
      const minStock = parseFloat(item.minStock.toString());
      return currentStock <= minStock && minStock > 0;
    }).length;

    const overstockItems = items.filter(item => {
      const currentStock = parseFloat(item.currentStock.toString());
      const maxStock = parseFloat(item.maxStock.toString());
      return currentStock >= maxStock && maxStock > 0;
    }).length;

    // Category breakdown
    const categoryMap = new Map<string, { value: number; items: number }>();
    
    items.forEach(item => {
      const currentStock = parseFloat(item.currentStock.toString());
      const unitPrice = parseFloat(item.unitPrice.toString());
      const itemValue = currentStock * unitPrice;
      
      const existing = categoryMap.get(item.category) || { value: 0, items: 0 };
      categoryMap.set(item.category, {
        value: existing.value + itemValue,
        items: existing.items + 1
      });
    });

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      value: data.value,
      items: data.items,
      percentage: totalValue > 0 ? (data.value / totalValue) * 100 : 0
    })).sort((a, b) => b.value - a.value);

    return {
      totalValue,
      totalItems: items.length,
      lowStockItems,
      overstockItems,
      categoryBreakdown
    };
  };

  const valuation = calculateValuation();

  const exportToCSV = () => {
    setIsExporting(true);
    
    try {
      // Prepare detailed inventory data
      const detailedData = items.map(item => {
        const currentStock = parseFloat(item.currentStock);
        const unitPrice = parseFloat(item.unitPrice);
        const totalValue = currentStock * unitPrice;
        const minStock = parseFloat(item.minStock);
        const maxStock = parseFloat(item.maxStock);
        
        let stockStatus = "Normal";
        if (currentStock <= minStock && minStock > 0) {
          stockStatus = "Low Stock";
        } else if (currentStock >= maxStock && maxStock > 0) {
          stockStatus = "Overstock";
        }
        
        return {
          "Item Name": item.name,
          "Category": item.category,
          "Unit": item.unit,
          "Current Stock": currentStock,
          "Unit Price": unitPrice,
          "Total Value": totalValue,
          "Min Stock": minStock,
          "Max Stock": maxStock,
          "Stock Status": stockStatus
        };
      });

      // Add summary data
      const summaryData = [
        { "Summary Metric": "Total Inventory Value", "Value": formatCurrency(valuation.totalValue) },
        { "Summary Metric": "Total Items", "Value": valuation.totalItems },
        { "Summary Metric": "Low Stock Items", "Value": valuation.lowStockItems },
        { "Summary Metric": "Overstock Items", "Value": valuation.overstockItems },
        { "Summary Metric": "Report Generated", "Value": new Date().toLocaleString() }
      ];

      // Category breakdown
      const categoryData = valuation.categoryBreakdown.map(cat => ({
        "Category": cat.category,
        "Total Value": formatCurrency(cat.value),
        "Item Count": cat.items,
        "Percentage": `${cat.percentage.toFixed(1)}%`
      }));

      // Convert to CSV
      const createCSV = (data: any[], title: string) => {
        if (data.length === 0) return "";
        
        const headers = Object.keys(data[0]);
        const csvContent = [
          `${title}`,
          "",
          headers.join(","),
          ...data.map(row => headers.map(header => `"${row[header]}"`).join(",")),
          ""
        ].join("\n");
        
        return csvContent;
      };

      const csvContent = [
        "INVENTORY VALUATION REPORT",
        `Generated on: ${new Date().toLocaleString()}`,
        "",
        createCSV(summaryData, "SUMMARY"),
        createCSV(categoryData, "CATEGORY BREAKDOWN"),
        createCSV(detailedData, "DETAILED INVENTORY")
      ].join("\n");

      // Download CSV
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `inventory-valuation-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Successful",
        description: "Inventory valuation report downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to generate inventory valuation report",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex-1">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Inventory Valuation</h2>
          <p className="text-sm md:text-base text-slate-600">Real-time inventory value analysis and reporting</p>
        </div>
        <Button 
          onClick={exportToCSV} 
          disabled={isExporting}
          className="gap-2 w-full sm:w-auto"
        >
          <Download className="h-4 w-4" />
          {isExporting ? "Generating..." : "Export Report"}
        </Button>
      </div>

      {/* Summary Cards - Mobile Responsive */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Total Value</CardTitle>
            <TrendingUp className="h-3 w-3 md:h-4 md:w-4 text-green-600" />
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            <div className="text-lg md:text-2xl font-bold text-green-600">
              {formatCurrency(valuation.totalValue)}
            </div>
            <p className="text-xs text-slate-600">Current inventory worth</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Total Items</CardTitle>
            <Package className="h-3 w-3 md:h-4 md:w-4 text-blue-600" />
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            <div className="text-lg md:text-2xl font-bold text-blue-600">
              {valuation.totalItems}
            </div>
            <p className="text-xs text-slate-600">Unique products</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className="h-3 w-3 md:h-4 md:w-4 text-orange-600" />
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            <div className="text-lg md:text-2xl font-bold text-orange-600">
              {valuation.lowStockItems}
            </div>
            <p className="text-xs text-slate-600">Items need restocking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Overstock</CardTitle>
            <TrendingDown className="h-3 w-3 md:h-4 md:w-4 text-red-600" />
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            <div className="text-lg md:text-2xl font-bold text-red-600">
              {valuation.overstockItems}
            </div>
            <p className="text-xs text-slate-600">Items overstocked</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Category Breakdown</CardTitle>
          <CardDescription>
            Inventory value distribution by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 md:space-y-4">
            {valuation.categoryBreakdown.map((category, index) => (
              <div key={index} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-lg gap-2">
                <div className="flex items-center gap-2 md:gap-3">
                  <Badge variant="outline" className="text-xs">{category.category}</Badge>
                  <span className="text-xs md:text-sm text-slate-600">
                    {category.items} item{category.items !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-sm md:text-base">{formatCurrency(category.value)}</div>
                  <div className="text-xs md:text-sm text-slate-600">{category.percentage.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Items List */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Inventory</CardTitle>
          <CardDescription>
            Individual item valuations and stock status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Mobile-friendly cards for small screens */}
          <div className="md:hidden space-y-3">
            {items
              .sort((a, b) => {
                const aValue = parseFloat(a.currentStock) * parseFloat(a.unitPrice);
                const bValue = parseFloat(b.currentStock) * parseFloat(b.unitPrice);
                return bValue - aValue;
              })
              .map((item) => {
                const currentStock = parseFloat(item.currentStock);
                const unitPrice = parseFloat(item.unitPrice);
                const totalValue = currentStock * unitPrice;
                const minStock = parseFloat(item.minStock);
                const maxStock = parseFloat(item.maxStock);
                
                let stockStatus = "Normal";
                let statusColor = "bg-green-100 text-green-800";
                
                if (currentStock <= minStock && minStock > 0) {
                  stockStatus = "Low Stock";
                  statusColor = "bg-orange-100 text-orange-800";
                } else if (currentStock >= maxStock && maxStock > 0) {
                  stockStatus = "Overstock";
                  statusColor = "bg-red-100 text-red-800";
                }

                return (
                  <div key={item.id} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-sm">{item.name}</div>
                      <Badge variant="outline" className={`text-xs ${statusColor}`}>
                        {stockStatus}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-600">{item.category} • {item.unit}</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500">Stock:</span> {currentStock}
                      </div>
                      <div>
                        <span className="text-slate-500">Unit Price:</span> {formatCurrency(unitPrice)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-sm">{formatCurrency(totalValue)}</div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Desktop table for larger screens */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Item</th>
                  <th className="text-left p-2">Category</th>
                  <th className="text-right p-2">Stock</th>
                  <th className="text-right p-2">Unit Price</th>
                  <th className="text-right p-2">Total Value</th>
                  <th className="text-center p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {items
                  .sort((a, b) => {
                    const aValue = parseFloat(a.currentStock) * parseFloat(a.unitPrice);
                    const bValue = parseFloat(b.currentStock) * parseFloat(b.unitPrice);
                    return bValue - aValue;
                  })
                  .map((item) => {
                    const currentStock = parseFloat(item.currentStock);
                    const unitPrice = parseFloat(item.unitPrice);
                    const totalValue = currentStock * unitPrice;
                    const minStock = parseFloat(item.minStock);
                    const maxStock = parseFloat(item.maxStock);
                    
                    let stockStatus = "Normal";
                    let statusColor = "bg-green-100 text-green-800";
                    
                    if (currentStock <= minStock && minStock > 0) {
                      stockStatus = "Low Stock";
                      statusColor = "bg-orange-100 text-orange-800";
                    } else if (currentStock >= maxStock && maxStock > 0) {
                      stockStatus = "Overstock";
                      statusColor = "bg-red-100 text-red-800";
                    }

                    return (
                      <tr key={item.id} className="border-b hover:bg-slate-50">
                        <td className="p-2">
                          <div>
                            <div className="font-medium">{item.name}</div>
                            <div className="text-xs text-slate-500">{item.unit}</div>
                          </div>
                        </td>
                        <td className="p-2">{item.category}</td>
                        <td className="p-2 text-right">{currentStock}</td>
                        <td className="p-2 text-right">{formatCurrency(unitPrice)}</td>
                        <td className="p-2 text-right font-semibold">
                          {formatCurrency(totalValue)}
                        </td>
                        <td className="p-2 text-center">
                          <Badge variant="outline" className={statusColor}>
                            {stockStatus}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}