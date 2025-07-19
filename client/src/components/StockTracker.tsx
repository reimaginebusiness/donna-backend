import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Package, Plus, Minus, Edit, DollarSign, TrendingUp, AlertTriangle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddItemDialog } from "./AddItemDialog";
import { EditItemDialog } from "./EditItemDialog";
import { InventoryValuation } from "./InventoryValuation";
import { OpeningClosingStock } from "./OpeningClosingStock";
import { formatCurrency } from "@/lib/utils";
import type { InventoryItem, Transaction } from "@shared/schema";

// Constants as specified in instructions
const CATEGORIES = [
  { value: "Raw Materials", label: "Raw Material", color: "bg-blue-100 text-blue-800" },
  { value: "Semi-finished", label: "Semi-finished", color: "bg-orange-100 text-orange-800" },
  { value: "Packaging", label: "Packaging", color: "bg-purple-100 text-purple-800" },
  { value: "Finished Products", label: "Finished Product", color: "bg-green-100 text-green-800" },
];

const UNITS = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "liter", label: "Liter (liter)" },
  { value: "ml", label: "Milliliter (ml)" },
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "pack", label: "Pack" },
  { value: "box", label: "Box" },
];

interface StockTrackerProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function StockTracker({ onDateRangeChange }: StockTrackerProps) {
  const [stockSubTab, setStockSubTab] = useState("inventory");
  const [transactionSubTab, setTransactionSubTab] = useState("recent");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // Initialize with current month for date filtering
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start, end };
  });

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);

  // API Queries as specified
  const { data: items = [], isLoading: itemsLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
    select: (data) => data?.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (selectedCategory === "all" || item.category === selectedCategory)
    ) || [],
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  // Calculate stats as specified
  const today = new Date().toDateString();
  const todayTransactions = transactions.filter(t => new Date(t.createdAt || '').toDateString() === today);
  const lowStockCount = items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock)).length;
  const categoriesCount = [...new Set(items.map(item => item.category))].length;

  const statsData = {
    totalItems: items.length,
    lowStockCount,
    todayTransactions: todayTransactions.length,
    categories: categoriesCount,
  };

  const getItemStatus = (item: InventoryItem) => {
    const currentStock = parseFloat(item.currentStock);
    const minStock = parseFloat(item.minStock);
    
    if (currentStock <= 0) return "Out of Stock";
    if (currentStock <= minStock) return "Low Stock";
    return "In Stock";
  };

  const renderInventoryTab = () => (
    <div>
      {/* Search and Filter Bar */}
      <div className="flex gap-4 items-center mb-6">
        <Input 
          placeholder="Search items..." 
          value={searchTerm} 
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1"
        />
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="Raw Materials">Raw Material</SelectItem>
            <SelectItem value="Semi-finished">Semi-finished</SelectItem>
            <SelectItem value="Packaging">Packaging</SelectItem>
            <SelectItem value="Finished Products">Finished Product</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={() => setStockSubTab("add-item")}>Add Item</Button>
      </div>

      {/* Items List Display */}
      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            No items found. Add your first inventory item to get started.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium">{item.name}</h3>
                  <Badge variant="outline">{item.category}</Badge>
                  <span className="text-sm text-slate-500 ml-2">{item.currentStock} {item.unit}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={parseFloat(item.currentStock) <= parseFloat(item.minStock) ? "destructive" : "secondary"}>
                  {parseFloat(item.currentStock) <= 0 ? "Out of Stock" : 
                   parseFloat(item.currentStock) <= parseFloat(item.minStock) ? "Low Stock" : "In Stock"}
                </Badge>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => {
                    setEditingItem(item);
                    setEditDialogOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderTransactionsTab = () => (
    <div>
      {/* Transactions Sub-Navigation */}
      <div className="flex space-x-1 bg-slate-50 rounded-lg p-1 mb-6">
        <button 
          onClick={() => setTransactionSubTab("recent")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            transactionSubTab === "recent" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          📋 Recent Transactions
        </button>
        <button 
          onClick={() => setTransactionSubTab("opening-closing")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            transactionSubTab === "opening-closing" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          📊 Opening & Closing Stock
        </button>
      </div>

      {/* Transaction Sub-Tab Content */}
      {transactionSubTab === "recent" && (
        <div>
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4">Recent Transactions</h3>
          </div>
          <div className="space-y-4">
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                No transactions found. Stock movements will appear here.
              </div>
            ) : (
              transactions.map((transaction) => {
                const item = items.find(i => i.id === transaction.itemId);
                return (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        transaction.type === 'in' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {transaction.type === 'in' ? 
                          <Plus className="h-5 w-5 text-green-600" /> : 
                          <Minus className="h-5 w-5 text-red-600" />
                        }
                      </div>
                      <div>
                        <p className="font-medium">{item?.name || 'Unknown Item'}</p>
                        <p className="text-sm text-slate-500">
                          {transaction.type === 'in' ? 'Stock In' : 'Stock Out'} • {transaction.quantity} {item?.unit || 'units'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {transaction.date ? new Date(transaction.date).toLocaleDateString() : new Date(transaction.createdAt || '').toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={transaction.type === 'in' ? 'border-green-200 text-green-700' : 'border-red-200 text-red-700'}>
                        {transaction.type === 'in' ? 'In' : 'Out'}
                      </Badge>
                      {transaction.notes && (
                        <p className="text-xs text-slate-500 mt-1 max-w-32 truncate">{transaction.notes}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {transactionSubTab === "opening-closing" && <OpeningClosingStock />}
    </div>
  );

  const renderAddItemTab = () => (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold mb-2">Add New Item</h3>
        <p className="text-slate-600">Add items to your inventory system</p>
      </div>
      
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border">
        <Package className="h-16 w-16 mx-auto text-blue-600 mb-4" />
        <h4 className="text-lg font-semibold mb-2 text-center">Item Management Ready</h4>
        <p className="text-slate-600 mb-4 text-center">Complete item creation form with validation ready to implement.</p>
        
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          {CATEGORIES.map((category) => (
            <Badge key={category.value} variant="outline">{category.label}</Badge>
          ))}
        </div>
        
        <div className="text-center">
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Open Add Item Form
          </Button>
        </div>
      </div>
    </div>
  );

  const renderCOGSTab = () => (
    <div>
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold mb-2">Cost of Goods Sold (COGS)</h3>
        <p className="text-slate-600">Track your inventory costs and profitability</p>
      </div>
      
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border">
        <DollarSign className="h-16 w-16 mx-auto text-purple-600 mb-4" />
        <h4 className="text-lg font-semibold mb-2 text-center">COGS Reporting System</h4>
        <p className="text-slate-600 mb-4 text-center">Advanced cost analysis and profitability tracking ready for implementation.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg">
            <p className="text-sm text-slate-600">Total Cost</p>
            <p className="text-xl font-bold">₹0</p>
          </div>
          <div className="bg-white p-4 rounded-lg">
            <p className="text-sm text-slate-600">Avg. Cost/Unit</p>
            <p className="text-xl font-bold">₹0</p>
          </div>
          <div className="bg-white p-4 rounded-lg">
            <p className="text-sm text-slate-600">Margin</p>
            <p className="text-xl font-bold">0%</p>
          </div>
        </div>
      </div>
    </div>
  );

  if (itemsLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-slate-600">Loading inventory...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Stock Tracker</h2>
        <p className="text-slate-600">Manage your inventory with comprehensive tracking</p>
      </div>

      {/* Stats Grid (4 cards) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Items</p>
                <p className="text-2xl font-bold">{statsData.totalItems}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Low Stock Alerts</p>
                <p className="text-2xl font-bold">{statsData.lowStockCount}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Today's Transactions</p>
                <p className="text-2xl font-bold">{statsData.todayTransactions}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Categories</p>
                <p className="text-2xl font-bold">{statsData.categories}</p>
              </div>
              <Package className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stock Tracker Sub-Navigation */}
      <nav className="flex space-x-1 bg-slate-100 rounded-lg p-1 mb-6">
        <button 
          onClick={() => setStockSubTab("inventory")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            stockSubTab === "inventory" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          📦 Inventory
        </button>
        <button 
          onClick={() => setStockSubTab("transactions")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            stockSubTab === "transactions" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          📋 Transactions
        </button>
        <button 
          onClick={() => setStockSubTab("add-item")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            stockSubTab === "add-item" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          ➕ Add Item
        </button>

        <button 
          onClick={() => setStockSubTab("valuation")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            stockSubTab === "valuation" 
              ? "bg-white text-slate-900 shadow-sm" 
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          💰 Valuation
        </button>
      </nav>

      {/* Tab Content */}
      {stockSubTab === "inventory" && renderInventoryTab()}
      {stockSubTab === "transactions" && renderTransactionsTab()}
      {stockSubTab === "add-item" && renderAddItemTab()}

      {stockSubTab === "valuation" && <InventoryValuation />}

      {/* Dialogs */}
      <AddItemDialog 
        open={addDialogOpen} 
        onOpenChange={setAddDialogOpen}
      />
      
      <EditItemDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        item={editingItem}
      />
    </div>
  );
}
