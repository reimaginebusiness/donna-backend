import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Users, Settings, Bus } from "lucide-react";
import type { CashEntry, InventoryItem } from "@shared/schema";

export function BusinessDrivers() {
  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Calculate financial metrics
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const thisMonthEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate.getMonth() === currentMonth && entryDate.getFullYear() === currentYear;
  });

  const revenue = thisMonthEntries
    .filter(entry => entry.type === "inflow" && entry.category === "Sales Revenue")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalInflow = thisMonthEntries
    .filter(entry => entry.type === "inflow")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalOutflow = thisMonthEntries
    .filter(entry => entry.type === "outflow")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const netProfitMargin = revenue > 0 ? ((totalInflow - totalOutflow) / revenue) * 100 : 0;
  const netCashFlow = totalInflow - totalOutflow;

  // Calculate inventory turnover (simplified)
  const totalInventoryValue = items.reduce((sum, item) => {
    return sum + (parseFloat(item.currentStock) * parseFloat(item.unitPrice));
  }, 0);

  const quadrants = [
    {
      title: "Financial",
      icon: TrendingUp,
      color: "blue",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      textColor: "text-blue-900",
      metrics: [
        { label: "Monthly Revenue", value: `$${revenue.toLocaleString()}` },
        { label: "Net Profit Margin", value: `${netProfitMargin.toFixed(1)}%` },
        { label: "Cash Flow", value: `${netCashFlow >= 0 ? '+' : ''}$${netCashFlow.toLocaleString()}`, color: netCashFlow >= 0 ? "text-green-600" : "text-red-600" },
      ],
    },
    {
      title: "Customers",
      icon: Users,
      color: "green",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
      textColor: "text-green-900",
      metrics: [
        { label: "Active Customers", value: "1,247" },
        { label: "Customer Satisfaction", value: "4.8/5" },
        { label: "Retention Rate", value: "89%" },
      ],
    },
    {
      title: "Operations",
      icon: Settings,
      color: "orange",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
      textColor: "text-orange-900",
      metrics: [
        { label: "Inventory Value", value: `$${totalInventoryValue.toLocaleString()}` },
        { label: "Order Fulfillment", value: "98.5%" },
        { label: "Average Delivery Time", value: "2.1 days" },
      ],
    },
    {
      title: "People",
      icon: Bus,
      color: "purple",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
      textColor: "text-purple-900",
      metrics: [
        { label: "Team Members", value: "24" },
        { label: "Employee Satisfaction", value: "4.6/5" },
        { label: "Productivity Index", value: "94%" },
      ],
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Business Drivers</h2>
        <p className="text-slate-600">Monitor key performance indicators across all business areas</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {quadrants.map((quadrant, index) => (
          <div
            key={index}
            className={`${quadrant.bgColor} rounded-lg p-6 border ${quadrant.borderColor}`}
          >
            <h3 className={`text-lg font-semibold ${quadrant.textColor} mb-4`}>
              <quadrant.icon className="w-5 h-5 inline mr-2" />
              {quadrant.title}
            </h3>
            <div className="space-y-3">
              {quadrant.metrics.map((metric, metricIndex) => (
                <div key={metricIndex} className="flex justify-between items-center">
                  <span className={`text-sm ${quadrant.textColor.replace('900', '700')}`}>
                    {metric.label}
                  </span>
                  <span className={`font-bold ${metric.color || quadrant.textColor}`}>
                    {metric.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 p-4 bg-slate-50 rounded-lg">
        <p className="text-sm text-slate-600">
          <strong>Note:</strong> Customer and People metrics are simulated for demonstration purposes. 
          In a production environment, these would be integrated with CRM and HR systems to show actual data.
        </p>
      </div>
    </div>
  );
}
