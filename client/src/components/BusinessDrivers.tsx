import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import { 
  DollarSign, 
  Users, 
  Settings, 
  TrendingUp, 
  Receipt, 
  ArrowUpDown, 
  ShoppingCart, 
  Calendar,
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
  Smile
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { BusinessDriver, InsertBusinessDriver } from "@shared/schema";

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
    { id: "revenue", name: "Revenue", unit: "₹", icon: DollarSign },
    { id: "profit_margin", name: "Profit Margin", unit: "%", icon: TrendingUp },
    { id: "cogs", name: "Cost of Goods Sold", unit: "₹", icon: Receipt },
    { id: "cash_flow", name: "Cash Flow", unit: "₹", icon: ArrowUpDown },
    { id: "avg_order_value", name: "Average Order Value", unit: "₹", icon: ShoppingCart },
    { id: "monthly_recurring", name: "Monthly Recurring Revenue", unit: "₹", icon: Calendar }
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
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);
  const [metricValues, setMetricValues] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  // Initialize with current month for date filtering
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start, end };
  });

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);

  // Fetch business drivers
  const { data: allBusinessDrivers = [] } = useQuery<BusinessDriver[]>({
    queryKey: ["/api/business-drivers"],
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
      setSelectedMetrics([]);
      setMetricValues({});
    },
  });

  const toggleMetric = (metricId: string) => {
    setSelectedMetrics(prev => 
      prev.includes(metricId) 
        ? prev.filter(id => id !== metricId)
        : [...prev, metricId]
    );
  };

  const handleSubmitEntry = async () => {
    const today = new Date().toISOString();
    const entryData: InsertBusinessDriver = {
      date: today,
      newCustomers: selectedMetrics.includes("new_customers") ? parseInt(metricValues.new_customers) || 0 : 0,
      returningCustomers: selectedMetrics.includes("returning_customers") ? parseInt(metricValues.returning_customers) || 0 : 0,
      totalOrders: selectedMetrics.includes("orders_processed") ? parseInt(metricValues.orders_processed) || 0 : 0,
      averageOrderValue: selectedMetrics.includes("avg_order_value") ? metricValues.avg_order_value || "0" : "0",
      totalInquiries: selectedMetrics.includes("referral_count") ? parseInt(metricValues.referral_count) || 0 : 0,
      notes: "Quick entry from Business Drivers dashboard"
    };

    await createDriverMutation.mutateAsync(entryData);
  };

  const getMetricValue = (metricId: string) => {
    // Get latest values from business drivers data
    const latestDriver = businessDrivers[0];
    if (!latestDriver) return "0";
    
    switch (metricId) {
      case "new_customers":
        return latestDriver.newCustomers?.toString() || "0";
      case "returning_customers":
        return latestDriver.returningCustomers?.toString() || "0";
      case "orders_processed":
        return latestDriver.totalOrders?.toString() || "0";
      case "avg_order_value":
        return latestDriver.averageOrderValue || "0";
      default:
        return "0";
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Business Drivers</h1>
          <p className="text-slate-600 text-lg">Track key metrics across your business quadrants</p>
        </div>
        <div className="bg-white border rounded-lg p-4 md:min-w-[300px]">
          <h3 className="text-sm font-medium text-slate-900 mb-3">Select Period</h3>
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
          />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <nav className="flex space-x-1 bg-slate-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "overview"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            📊 Overview
          </button>
          <button
            onClick={() => setActiveTab("entry")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "entry"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ➕ Quick Entry
          </button>
          <button
            onClick={() => setActiveTab("trends")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "trends"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            📈 Trends
          </button>
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 4-Quadrant Grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {BUSINESS_QUADRANTS.map((quadrant) => (
              <Card key={quadrant.id} className={`${quadrant.color} ${quadrant.borderColor} border-2`}>
                <CardHeader>
                  <CardTitle className={`flex items-center gap-2 ${quadrant.textColor}`}>
                    <quadrant.icon className="h-5 w-5" />
                    {quadrant.name}
                  </CardTitle>
                  <CardDescription>{quadrant.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {PREDEFINED_METRICS[quadrant.id].slice(0, 3).map((metric) => (
                      <div key={metric.id} className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <metric.icon className="h-4 w-4 text-slate-500" />
                          <span className="text-sm text-slate-700">{metric.name}</span>
                        </div>
                        <span className={`text-sm font-medium ${quadrant.textColor}`}>
                          {getMetricValue(metric.id)} {metric.unit}
                        </span>
                      </div>
                    ))}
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
        </div>
      )}

      {/* Quick Entry Tab */}
      {activeTab === "entry" && (
        <Card>
          <CardHeader>
            <CardTitle>Quick Entry</CardTitle>
            <CardDescription>Select metrics to track for today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {BUSINESS_QUADRANTS.map((quadrant) => (
                <div key={quadrant.id} className="space-y-3">
                  <h4 className={`font-medium ${quadrant.textColor} flex items-center gap-2`}>
                    <quadrant.icon className="h-4 w-4" />
                    {quadrant.name}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PREDEFINED_METRICS[quadrant.id].map((metric) => (
                      <div key={metric.id} className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          id={metric.id}
                          checked={selectedMetrics.includes(metric.id)}
                          onChange={() => toggleMetric(metric.id)}
                          className="rounded border-slate-300"
                        />
                        <label htmlFor={metric.id} className="text-sm font-medium text-slate-700">
                          {metric.name}
                        </label>
                        {selectedMetrics.includes(metric.id) && (
                          <Input
                            type="number"
                            placeholder={`Enter ${metric.unit}`}
                            value={metricValues[metric.id] || ""}
                            onChange={(e) => setMetricValues(prev => ({
                              ...prev,
                              [metric.id]: e.target.value
                            }))}
                            className="w-20 h-8 text-xs"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              
              <div className="pt-4 border-t">
                <Button 
                  onClick={handleSubmitEntry} 
                  className="w-full"
                  disabled={selectedMetrics.length === 0 || createDriverMutation.isPending}
                >
                  {createDriverMutation.isPending ? "Saving..." : "Save Today's Metrics"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trends Tab */}
      {activeTab === "trends" && (
        <Card>
          <CardHeader>
            <CardTitle>Business Trends</CardTitle>
            <CardDescription>Historical performance analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center py-8">
                <p className="text-slate-500">Trends analysis coming soon...</p>
                <p className="text-sm text-slate-400">Add more business driver entries to see trends</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}