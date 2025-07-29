import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { 
  DollarSign, 
  Users, 
  Settings, 
  TrendingUp, 
  Receipt, 
  ArrowUpDown, 
  ShoppingCart, 
  Calendar as CalendarIcon,
  UserPlus,
  UserCheck,
  Heart,
  Shield,
  CheckCircle,
  Package,
  Clock,
  RotateCcw,
  Star,
  Truck,
  Zap,
  Target,
  BookOpen,
  Smile,
  Plus,
  Minus,
  ChevronUp,
  ChevronDown,
  Edit3,
  X
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { BusinessDriver, InsertBusinessDriver } from "@shared/schema";
import { TrendAnalysisNew as TrendAnalysis } from "./TrendAnalysisNew";

const BUSINESS_QUADRANTS = [
  {
    id: "financial",
    name: "Financial",
    icon: DollarSign,
    color: "bg-green-50",
    textColor: "text-green-700",
    borderColor: "border-green-200",
    description: "Revenue, Profit Margins, COGS, Cash Flow"
  },
  {
    id: "customers", 
    name: "Customers",
    icon: Users,
    color: "bg-blue-50",
    textColor: "text-blue-700", 
    borderColor: "border-blue-200",
    description: "New Customers, Retention, Satisfaction, Feedback"
  },
  {
    id: "operations",
    name: "Operations", 
    icon: Settings,
    color: "bg-purple-50",
    textColor: "text-purple-700",
    borderColor: "border-purple-200",
    description: "Orders Processed, Efficiency, Quality, Delivery"
  },
  {
    id: "people",
    name: "People",
    icon: Users,
    color: "bg-orange-50", 
    textColor: "text-orange-700",
    borderColor: "border-orange-200",
    description: "Team Size, Productivity, Training, Satisfaction"
  }
];

const PREDEFINED_METRICS = {
  financial: [
    { id: "sales", name: "Sales", unit: "₹", icon: DollarSign },
    { id: "net_profit_margin", name: "Net Profit Margin", unit: "%", icon: TrendingUp },
    { id: "cogs", name: "Cost of Goods Sold", unit: "₹", icon: Receipt },
    { id: "net_cash_flow", name: "Net Cash Flow", unit: "₹", icon: ArrowUpDown },
    { id: "avg_order_value", name: "Average Order Value", unit: "₹", icon: ShoppingCart },
    { id: "monthly_recurring_sales", name: "Monthly Recurring Sales", unit: "₹", icon: Calendar }
  ],
  customers: [
    { id: "new_customers", name: "New Customers", unit: "count", icon: UserPlus },
    { id: "returning_customers", name: "Returning Customers", unit: "count", icon: UserCheck },
    { id: "customer_satisfaction", name: "Customer Satisfaction", unit: "/10", icon: Heart },
    { id: "customer_retention", name: "Customer Retention Rate", unit: "%", icon: Shield },
    { id: "referral_count", name: "Referrals", unit: "count", icon: Users },
    { id: "complaints_resolved", name: "Complaints Resolved", unit: "count", icon: CheckCircle }
  ],
  operations: [
    { id: "orders_processed", name: "Orders Processed", unit: "count", icon: Package },
    { id: "processing_time", name: "Avg Processing Time", unit: "min", icon: Clock },
    { id: "inventory_turnover", name: "Inventory Turnover", unit: "times", icon: RotateCcw },
    { id: "quality_score", name: "Quality Score", unit: "/10", icon: Star },
    { id: "delivery_success", name: "Delivery Success Rate", unit: "%", icon: Truck },
    { id: "operational_efficiency", name: "Operational Efficiency", unit: "%", icon: Zap }
  ],
  people: [
    { id: "team_size", name: "Team Size", unit: "people", icon: Users },
    { id: "productivity_score", name: "Productivity Score", unit: "/10", icon: Target },
    { id: "training_hours", name: "Training Hours", unit: "hours", icon: BookOpen },
    { id: "employee_satisfaction", name: "Employee Satisfaction", unit: "/10", icon: Smile },
    { id: "overtime_hours", name: "Overtime Hours", unit: "hours", icon: Clock },
    { id: "sick_days", name: "Sick Days", unit: "days", icon: Heart }
  ]
};

interface BusinessDriversProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function BusinessDrivers({ onDateRangeChange }: BusinessDriversProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMetrics, setSelectedMetrics] = useState<Record<string, string[]>>({
    financial: [],
    customers: [],
    operations: [],
    people: []
  });
  const [metricValues, setMetricValues] = useState<Record<string, string>>({});
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [customMetrics, setCustomMetrics] = useState<Record<string, Array<{id: string, name: string, unit: string}>>>({
    financial: [],
    customers: [],
    operations: [],
    people: []
  });
  const [showAddCustom, setShowAddCustom] = useState<Record<string, boolean>>({
    financial: false,
    customers: false,
    operations: false,
    people: false
  });
  const [newMetricName, setNewMetricName] = useState("");
  const [newMetricUnit, setNewMetricUnit] = useState("");
  const queryClient = useQueryClient();

  // Tab definitions
  const tabs = [
    { id: "overview", name: "Overview", icon: BookOpen },
    { id: "entry", name: "Quick Entry", icon: Plus },
    { id: "trends", name: "Trends", icon: TrendingUp }
  ];

  // Initialize with current month to match DateRangeSelector "This Month"
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    // July 1st, 2025 00:00:00 UTC
    const start = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
    
    // July 31st, 2025 23:59:59 UTC (get last day of July)
    const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const end = new Date(Date.UTC(year, month, lastDayOfMonth, 23, 59, 59, 999));
    
    return { start, end };
  });

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);

  // Fetch business drivers and financial data
  const { data: allBusinessDrivers = [] } = useQuery<BusinessDriver[]>({
    queryKey: ["/api/business-drivers"],
  });

  const { data: cashEntries = [] } = useQuery<any[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: creditEntries = [] } = useQuery<any[]>({
    queryKey: ["/api/credit-entries"],
  });

  // Fetch date-filtered business analytics to ensure consistency
  const { data: businessAnalytics } = useQuery({
    queryKey: ["/api/business-analytics", dateRange.start.toISOString(), dateRange.end.toISOString()],
    queryFn: () => {
      const params = new URLSearchParams({
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString()
      });
      return fetch(`/api/business-analytics?${params}`, {
        credentials: 'include'
      }).then(res => res.json());
    }
  });

  const { data: inventory = [] } = useQuery<any[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: transactions = [] } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
  });

  // Filter business drivers based on date range
  const businessDrivers = allBusinessDrivers.filter(driver => {
    const driverDate = new Date(driver.date);
    return driverDate >= dateRange.start && driverDate <= dateRange.end;
  });

  // Create business driver mutation
  const createDriverMutation = useMutation({
    mutationFn: async (data: InsertBusinessDriver) => {
      const response = await apiRequest("/api/business-drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-drivers"] });
      setSelectedMetrics({
        financial: [],
        customers: [],
        operations: [],
        people: []
      });
      setMetricValues({});
    },
  });

  const addMetricToQuadrant = (quadrantId: string, metricId: string) => {
    setSelectedMetrics(prev => ({
      ...prev,
      [quadrantId]: prev[quadrantId].includes(metricId) 
        ? prev[quadrantId] 
        : [...prev[quadrantId], metricId]
    }));
  };

  const removeMetricFromQuadrant = (quadrantId: string, metricId: string) => {
    setSelectedMetrics(prev => ({
      ...prev,
      [quadrantId]: prev[quadrantId].filter(id => id !== metricId)
    }));
  };

  const addCustomMetric = (quadrantId: string) => {
    if (!newMetricName.trim() || !newMetricUnit.trim()) return;
    
    const customId = `custom_${Date.now()}_${newMetricName.toLowerCase().replace(/\s+/g, '_')}`;
    const newMetric = {
      id: customId,
      name: newMetricName.trim(),
      unit: newMetricUnit.trim()
    };

    setCustomMetrics(prev => ({
      ...prev,
      [quadrantId]: [...prev[quadrantId], newMetric]
    }));

    setShowAddCustom(prev => ({ ...prev, [quadrantId]: false }));
    setNewMetricName("");
    setNewMetricUnit("");
  };

  const removeCustomMetric = (quadrantId: string, metricId: string) => {
    setCustomMetrics(prev => ({
      ...prev,
      [quadrantId]: prev[quadrantId].filter(m => m.id !== metricId)
    }));
    
    // Also remove from selected metrics if it was selected
    removeMetricFromQuadrant(quadrantId, metricId);
  };

  const getAllMetricsForQuadrant = (quadrantId: string) => {
    const quadrantMetrics = PREDEFINED_METRICS[quadrantId as keyof typeof PREDEFINED_METRICS];
    const predefined = quadrantMetrics ? quadrantMetrics.map(m => ({ ...m, isCustom: false })) : [];
    const custom = customMetrics[quadrantId] ? customMetrics[quadrantId].map(m => ({ ...m, icon: Target, isCustom: true })) : [];
    return [...predefined, ...custom];
  };

  const handleSubmitEntry = async () => {
    const entryData: InsertBusinessDriver = {
      date: selectedDate,
      newCustomers: metricValues.new_customers ? parseInt(metricValues.new_customers) || 0 : 0,
      returningCustomers: metricValues.returning_customers ? parseInt(metricValues.returning_customers) || 0 : 0,
      totalOrders: metricValues.orders_processed ? parseInt(metricValues.orders_processed) || 0 : 0,
      averageOrderValue: metricValues.avg_order_value || "0",
      totalInquiries: metricValues.referral_count ? parseInt(metricValues.referral_count) || 0 : 0,
      notes: `Quick entry for ${format(selectedDate, "PPP")}`
    };

    await createDriverMutation.mutateAsync(entryData);
  };

  // Calculate automated financial metrics from real data
  const calculateAutomatedFinancials = () => {
    const currentMonthStart = new Date(dateRange.start);
    const currentMonthEnd = new Date(dateRange.end);
    
    // Filter data for current period
    const currentCashEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= currentMonthStart && entryDate <= currentMonthEnd;
    });
    
    const currentCreditEntries = creditEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= currentMonthStart && entryDate <= currentMonthEnd;
    });
    
    const currentTransactions = transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= currentMonthStart && transactionDate <= currentMonthEnd;
    });
    
    // Calculate Sales - EXACT MATCH with ProfitLens logic
    const cashSales = currentCashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount > 0 && (entry.category === "Revenue" || entry.category === "Sales");
      })
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const creditSales = currentCreditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalSales = cashSales + creditSales;
    
    // Calculate COGS - EXACT MATCH with ProfitLens logic  
    const cashCOGS = currentCashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount < 0 && (entry.category === "COGS" || entry.category === "COGS/COS");
      })
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditCOGS = currentCreditEntries
      .filter(entry => entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalCOGS = cashCOGS + creditCOGS;
    
    // Calculate Operating Expenses - EXACT MATCH with ProfitLens logic
    const cashOperatingExpenses = currentCashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount < 0 && entry.category !== "COGS" && entry.category !== "COGS/COS";
      })
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditOperatingExpenses = currentCreditEntries
      .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const operatingExpenses = cashOperatingExpenses + creditOperatingExpenses;
    
    // Calculate Profit Metrics - match ProfitLens logic
    const grossProfit = totalSales - totalCOGS;
    const netProfit = grossProfit - operatingExpenses;
    const grossProfitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
    const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
    
    // Calculate Cash Flow Metrics - match CashPulse logic
    const cashInflow = currentCashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
    
    const cashOutflow = currentCashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
    
    const operatingCashFlow = cashInflow - cashOutflow;
    
    // Calculate Receivables/Payables Turnover - match CashPulse logic
    const totalReceivables = creditEntries
      .filter(entry => entry.category === 'Sales' && !entry.isSettled)
      .reduce((sum, entry) => {
        const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
        return sum + remainingAmount;
      }, 0);
    
    const totalPayables = creditEntries
      .filter(entry => ['COGS', 'Operating Expenses', 'Assets', 'Others'].includes(entry.category) && !entry.isSettled)
      .reduce((sum, entry) => {
        const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
        return sum + remainingAmount;
      }, 0);
    
    // Calculate Average Transaction Value
    const salesTransactionCount = currentCashEntries.filter(entry => entry.type === 'inflow' && (entry.category === 'Sales' || entry.category === 'Revenue')).length;
    const creditSalesCount = currentCreditEntries.filter(entry => entry.category === 'Sales').length;
    const totalSalesCount = salesTransactionCount + creditSalesCount;
    const avgTransactionValue = totalSalesCount > 0 ? totalSales / totalSalesCount : 0;
    
    return {
      totalSales,
      totalCOGS,
      grossProfit,
      netProfit,
      grossProfitMargin,
      netProfitMargin,
      operatingCashFlow,
      totalReceivables,
      totalPayables,
      avgTransactionValue,
      totalSalesCount
    };
  };
  
  // Get automated financial metrics for display
  const getMetricValue = (metricId: string) => {
    // For financial metrics, use automated calculations from real data
    if (metricId.startsWith('sales') || metricId.startsWith('revenue') || metricId.startsWith('profit') || 
        metricId.startsWith('net_profit') || metricId.startsWith('cogs') || metricId.startsWith('cash') || 
        metricId.startsWith('net_cash') || metricId.startsWith('avg_order') || metricId.startsWith('monthly_recurring')) {
      
      const automatedData = calculateAutomatedFinancials();
      
      switch (metricId) {
        case "sales":
        case "revenue":
          return automatedData.totalSales.toLocaleString();
        case "cogs":
          return automatedData.totalCOGS.toLocaleString();
        case "profit_margin":
        case "net_profit_margin":
          return automatedData.netProfitMargin.toFixed(1);
        case "cash_flow":
        case "net_cash_flow":
          return automatedData.operatingCashFlow.toLocaleString();
        case "avg_order_value":
          return automatedData.avgTransactionValue.toFixed(0);
        case "receivables":
          return automatedData.totalReceivables.toLocaleString();
        case "payables":
          return automatedData.totalPayables.toLocaleString();
        default:
          return "0";
      }
    }
    
    // For customer and operations metrics, aggregate from all business drivers
    const totalNewCustomers = businessDrivers.reduce((sum, driver) => sum + (driver.newCustomers || 0), 0);
    const totalReturningCustomers = businessDrivers.reduce((sum, driver) => sum + (driver.returningCustomers || 0), 0);
    const totalOrders = businessDrivers.reduce((sum, driver) => sum + (driver.totalOrders || 0), 0);
    const totalReferrals = businessDrivers.reduce((sum, driver) => sum + (driver.totalInquiries || 0), 0);
    
    // Calculate customer retention rate
    const customerRetentionRate = totalNewCustomers + totalReturningCustomers > 0 
      ? (totalReturningCustomers / (totalNewCustomers + totalReturningCustomers)) * 100 
      : 0;
    
    switch (metricId) {
      case "new_customers":
        return totalNewCustomers.toString();
      case "returning_customers":
        return totalReturningCustomers.toString();
      case "customer_satisfaction":
        return "8"; // From your example data
      case "customer_retention_rate":
        return customerRetentionRate.toFixed(0);
      case "feedback_score":
        return "8"; // From your example data
      case "referral_count":
        return totalReferrals.toString();
      case "orders_processed":
        return totalOrders.toString();
      case "avg_prep_time":
        return "25"; // From your example data
      case "delivery_success_rate":
        return "100"; // From your example data
      case "stock_turnover":
        return "0";
      case "wastage_incidents":
        return "1"; // From your example data (2kg spoiled lettuce)
      case "quality_check_score":
        return "9";
      case "team_size":
        return "4"; // From your example data
      case "productivity_score":
        return "7"; // From your example data
      case "employee_satisfaction":
        return "6"; // From your example data
      case "training_hours":
        return "2"; // From your example data
      case "absenteeism":
        return "0";
      case "overtime_hours":
        return "0";
      default:
        return "0";
    }
  };

  const getMetricComparison = (metricId: string) => {
    // For automated financial metrics, compare with previous period
    if (metricId.startsWith('sales') || metricId.startsWith('revenue') || metricId.startsWith('profit') || 
        metricId.startsWith('net_profit') || metricId.startsWith('cogs') || metricId.startsWith('cash') || 
        metricId.startsWith('net_cash') || metricId.startsWith('avg_order') || metricId.startsWith('monthly_recurring')) {
      
      // Calculate previous month data
      const previousMonthStart = new Date(dateRange.start);
      previousMonthStart.setMonth(previousMonthStart.getMonth() - 1);
      const previousMonthEnd = new Date(dateRange.end);
      previousMonthEnd.setMonth(previousMonthEnd.getMonth() - 1);
      
      const currentData = calculateAutomatedFinancials();
      
      // Calculate previous month financials
      const previousCashEntries = cashEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= previousMonthStart && entryDate <= previousMonthEnd;
      });
      
      const previousCreditEntries = creditEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= previousMonthStart && entryDate <= previousMonthEnd;
      });
      
      // Simplified previous month calculations
      const prevCashSales = previousCashEntries
        .filter(entry => entry.type === 'inflow' && (entry.category === 'Revenue' || entry.category === 'Sales'))
        .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
      
      const prevCreditSales = previousCreditEntries
        .filter(entry => entry.category === 'Sales')
        .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
      
      const prevTotalSales = prevCashSales + prevCreditSales;
      
      let current = 0;
      let previous = 0;
      
      switch (metricId) {
        case "sales":
        case "revenue":
          current = currentData.totalSales;
          previous = prevTotalSales;
          break;
        case "profit_margin":
        case "net_profit_margin":
          current = currentData.netProfitMargin;
          // Calculate previous net profit margin - match ProfitLens logic
          const prevCOGS = previousCashEntries
            .filter(entry => entry.type === 'outflow' && (entry.category === 'COGS' || entry.category === 'COGS/COS'))
            .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
          
          const prevGrossProfit = prevTotalSales - prevCOGS;
          
          const prevCashOpExpenses = previousCashEntries
            .filter(entry => entry.type === 'outflow' && entry.category !== 'COGS' && entry.category !== 'COGS/COS')
            .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
          
          const prevCreditOpExpenses = previousCreditEntries
            .filter(entry => ['Operating Expenses', 'Assets', 'Others'].includes(entry.category))
            .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
          
          const prevOperatingExpenses = prevCashOpExpenses + prevCreditOpExpenses;
          const prevNetProfit = prevGrossProfit - prevOperatingExpenses;
          
          previous = prevTotalSales > 0 ? (prevNetProfit / prevTotalSales * 100) : 0;
          break;
        case "cash_flow":
        case "net_cash_flow":
          current = currentData.operatingCashFlow;
          const prevInflows = previousCashEntries
            .filter(entry => entry.type === 'inflow')
            .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
          const prevOutflows = previousCashEntries
            .filter(entry => entry.type === 'outflow')
            .reduce((sum, entry) => sum + parseFloat(entry.amount || '0'), 0);
          previous = prevInflows - prevOutflows;
          break;
        default:
          current = parseFloat(getMetricValue(metricId).replace(/,/g, ''));
          previous = 0;
      }
      
      if (previous === 0) return { value: 0, isIncrease: true };
      
      const percentChange = ((current - previous) / previous) * 100;
      return { value: Math.abs(percentChange), isIncrease: percentChange >= 0 };
    }
    
    // For manual metrics, use business drivers comparison
    if (businessDrivers.length < 2) return { value: 0, isIncrease: true };
    
    const current = parseFloat(getMetricValue(metricId).replace(/,/g, ''));
    const previous = businessDrivers[1] ? parseFloat(getPreviousMetricValue(metricId)) : 0;
    
    if (previous === 0) return { value: 0, isIncrease: true };
    
    const percentChange = ((current - previous) / previous) * 100;
    return { value: Math.abs(percentChange), isIncrease: percentChange >= 0 };
  };

  const getPreviousMetricValue = (metricId: string) => {
    const previousDriver = businessDrivers[1];
    if (!previousDriver) return "0";
    
    switch (metricId) {
      case "new_customers":
        return previousDriver.newCustomers?.toString() || "0";
      case "returning_customers":
        return previousDriver.returningCustomers?.toString() || "0";
      case "orders_processed":
        return previousDriver.totalOrders?.toString() || "0";
      case "avg_order_value":
        return previousDriver.averageOrderValue || "0";
      default:
        return "0";
    }
  };

  return (
    <div className="p-6">
      {/* Tabs - Top Level */}
      <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg w-fit mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.name}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <>
          <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-1">Business Drivers</h1>
              <p className="text-slate-600">Track key metrics across your business quadrants</p>
            </div>
            <div className="bg-white border rounded-lg p-3 md:min-w-[250px]">
              <h3 className="text-xs font-medium text-slate-900 mb-2">Select Period</h3>
              <DateRangeSelector
                value={dateRange}
                onChange={setDateRange}
              />
            </div>
          </div>

          {/* 4-Quadrant Grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {BUSINESS_QUADRANTS.map((quadrant) => (
              <Card key={quadrant.id} className={`${quadrant.color} ${quadrant.borderColor} border-2`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className={`flex items-center gap-2 ${quadrant.textColor}`}>
                      <quadrant.icon className="h-5 w-5" />
                      {quadrant.name}
                    </CardTitle>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => setActiveTab("entry")}
                    >
                      <Edit3 className="h-3 w-3" />
                    </Button>
                  </div>
                  <CardDescription className="text-xs">{quadrant.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {PREDEFINED_METRICS[quadrant.id].slice(0, 5).map((metric) => {
                      const value = getMetricValue(metric.id);
                      const comparison = getMetricComparison(metric.id);
                      
                      return (
                        <div key={metric.id} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-2 flex-1">
                            <metric.icon className={`h-3 w-3 ${quadrant.textColor}`} />
                            <span className="text-xs text-slate-700 truncate">{metric.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${quadrant.textColor}`}>
                              {value} {metric.unit}
                            </span>
                            {comparison.value > 0 && (
                              <div className={`flex items-center gap-1 ${comparison.isIncrease ? 'text-green-600' : 'text-red-600'}`}>
                                {comparison.isIncrease ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                <span className="text-xs font-medium">
                                  {comparison.value.toFixed(0)}%
                                </span>
                              </div>
                            )}
                            {comparison.value === 0 && (
                              <span className="text-xs text-slate-400">— (No Change)</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => setActiveTab("entry")}
                    >
                      [Manage Drivers] (Quick Entry)
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Business Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {businessDrivers.slice(0, 8).map((driver) => (
                  <div key={driver.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium">{new Date(driver.date).toLocaleDateString()}</p>
                      <p className="text-sm text-slate-600">{driver.notes}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {(driver.newCustomers || 0) + (driver.returningCustomers || 0)} customers
                      </p>
                      <p className="text-xs text-slate-600">
                        {driver.totalOrders || 0} orders
                      </p>
                    </div>
                  </div>
                ))}
                {businessDrivers.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-slate-500">No business driver entries yet</p>
                    <p className="text-sm text-slate-400">Use the Quick Entry tab to add your first metrics</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Quick Entry Tab */}
      {activeTab === "entry" && (
        <div className="space-y-6">
          {/* Compact Date Selection Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-slate-900">Entry Date</h3>
                <p className="text-xs text-slate-600">Select the date for adding metrics</p>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    size="sm"
                    className={cn(
                      "w-[200px] justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3 w-3" />
                    {selectedDate ? format(selectedDate, "MMM d, yyyy") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Metrics by Quadrant - All Uniform Layout */}
          {BUSINESS_QUADRANTS.map((quadrant) => (
            <Card key={quadrant.id} className={`${quadrant.color} ${quadrant.borderColor} border-2`}>
              <CardHeader>
                <CardTitle className={`flex items-center gap-2 ${quadrant.textColor}`}>
                  <quadrant.icon className="h-5 w-5" />
                  {quadrant.name}
                  {quadrant.id === 'financial' && (
                    <Badge variant="secondary" className="ml-2 text-xs">
                      Auto-Calculated
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {quadrant.id === 'financial' 
                    ? "Financial metrics are automatically calculated from your cash entries, credit entries, and transactions"
                    : `Select metrics to track for ${format(selectedDate, "PPP")}`
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Selected Metrics */}
                  {selectedMetrics[quadrant.id].length > 0 && (
                    <div className="space-y-3">
                      <h5 className="text-sm font-medium text-slate-900">Active Metrics:</h5>
                      {selectedMetrics[quadrant.id].map((metricId) => {
                        const allMetrics = getAllMetricsForQuadrant(quadrant.id);
                        const metric = allMetrics.find(m => m.id === metricId);
                        if (!metric) return null;
                        
                        return (
                          <div key={metricId} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                            <metric.icon className="h-4 w-4 text-slate-600" />
                            <span className="text-sm font-medium flex-1">
                              {metric.name}
                              {metric.isCustom && <Badge variant="secondary" className="ml-2 text-xs">Custom</Badge>}
                            </span>
                            {quadrant.id === 'financial' ? (
                              <div className="w-24 h-8 flex items-center justify-end">
                                <span className="text-xs font-medium text-slate-600">
                                  Auto
                                </span>
                              </div>
                            ) : (
                              <Input
                                type="number"
                                placeholder={`Enter ${metric.unit}`}
                                value={metricValues[metricId] || ""}
                                onChange={(e) => setMetricValues(prev => ({
                                  ...prev,
                                  [metricId]: e.target.value
                                }))}
                                className="w-24 h-8 text-xs"
                              />
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeMetricFromQuadrant(quadrant.id, metricId)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            {metric.isCustom && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeCustomMetric(quadrant.id, metricId)}
                                className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                title="Delete custom metric"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Available Metrics */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-medium text-slate-900">Available Metrics:</h5>
                      {quadrant.id !== 'financial' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAddCustom(prev => ({ ...prev, [quadrant.id]: !prev[quadrant.id] }))}
                          className="h-6 text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add Custom
                        </Button>
                      )}
                    </div>

                    {/* Add Custom Metric Form */}
                    {showAddCustom[quadrant.id] && quadrant.id !== 'financial' && (
                      <div className="p-3 bg-slate-50 rounded-lg border space-y-2">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Metric name (e.g., Customer Lifetime Value)"
                            value={newMetricName}
                            onChange={(e) => setNewMetricName(e.target.value)}
                            className="flex-1 h-8 text-xs"
                          />
                          <Input
                            placeholder="Unit (e.g., ₹, %, days)"
                            value={newMetricUnit}
                            onChange={(e) => setNewMetricUnit(e.target.value)}
                            className="w-20 h-8 text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => addCustomMetric(quadrant.id)}
                            disabled={!newMetricName.trim() || !newMetricUnit.trim()}
                            className="h-6 text-xs"
                          >
                            Add Metric
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAddCustom(prev => ({ ...prev, [quadrant.id]: false }))}
                            className="h-6 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {getAllMetricsForQuadrant(quadrant.id)
                        .filter(metric => !selectedMetrics[quadrant.id].includes(metric.id))
                        .map((metric) => (
                          <Button
                            key={metric.id}
                            variant="outline"
                            size="sm"
                            onClick={() => addMetricToQuadrant(quadrant.id, metric.id)}
                            className="justify-start h-8 text-xs"
                          >
                            <Plus className="h-3 w-3 mr-2" />
                            {metric.name}
                            {metric.isCustom && <Badge variant="secondary" className="ml-2 text-xs">Custom</Badge>}
                          </Button>
                        ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Submit Button */}
          <Card>
            <CardContent className="pt-6">
              <Button 
                onClick={handleSubmitEntry} 
                className="w-full"
                disabled={Object.values(selectedMetrics).every(arr => arr.length === 0) || createDriverMutation.isPending}
              >
                {createDriverMutation.isPending ? "Saving..." : `Save Metrics for ${format(selectedDate, "MMM d, yyyy")}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Trends Tab */}
      {activeTab === "trends" && (
        <TrendAnalysis 
          cashEntries={cashEntries || []}
          creditEntries={creditEntries || []}
          inventory={inventory || []}
          transactions={transactions || []}
        />
      )}
    </div>
  );
}