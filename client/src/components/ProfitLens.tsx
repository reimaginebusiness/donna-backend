import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import type { CashEntry } from "@shared/schema";

export function ProfitLens() {
  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  // Calculate financial metrics
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const thisMonthEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate.getMonth() === currentMonth && entryDate.getFullYear() === currentYear;
  });

  const revenue = thisMonthEntries
    .filter(entry => entry.type === "inflow" && entry.category === "Sales")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalInflow = thisMonthEntries
    .filter(entry => entry.type === "inflow")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalOutflow = thisMonthEntries
    .filter(entry => entry.type === "outflow")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  // Calculate actual COGS from entries
  const cogs = thisMonthEntries
    .filter(entry => entry.type === "outflow" && entry.category === "COGS/COS")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
  
  const grossProfit = revenue - cogs;
  
  // Calculate operating expenses (excluding COGS)
  const operatingExpenses = thisMonthEntries
    .filter(entry => entry.type === "outflow" && entry.category !== "COGS/COS")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
  const netProfit = grossProfit - operatingExpenses;

  // Calculate financial ratios
  const netProfitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;
  const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

  const financialData = [
    { label: "Revenue", value: revenue, color: "text-green-600" },
    { label: "Cost of Goods Sold", value: -cogs, color: "text-red-600" },
    { label: "Gross Profit", value: grossProfit, color: "text-blue-600" },
    { label: "Operating Expenses", value: -operatingExpenses, color: "text-red-600" },
    { label: "Net Profit", value: netProfit, color: netProfit >= 0 ? "text-green-600" : "text-red-600", isFinal: true },
  ];

  const metrics = [
    { label: "Net Profit Margin", value: `${netProfitMargin.toFixed(1)}%`, color: "text-blue-900" },
    { label: "Gross Margin", value: `${grossMargin.toFixed(1)}%`, color: "text-green-900" },
    { label: "Current Ratio", value: "0.0", color: "text-purple-900" },
    { label: "ROI", value: "0.0%", color: "text-orange-900" },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Profit Lens</h2>
        <p className="text-slate-600">Financial analysis and P&L statements</p>
      </div>

      {/* P&L Summary */}
      <div className="bg-white border rounded-lg p-6 mb-8">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Profit & Loss Statement</h3>
        <div className="space-y-4">
          {financialData.map((item, index) => (
            <div
              key={index}
              className={`flex justify-between items-center py-2 ${
                item.isFinal ? 'border-b-2 border-t border-slate-300' : 'border-b border-slate-200'
              }`}
            >
              <span className={`font-medium ${item.isFinal ? 'text-slate-900 font-bold' : 'text-slate-900'}`}>
                {item.label}
              </span>
              <span className={`font-bold ${item.isFinal ? 'text-lg' : ''} ${item.color}`}>
                {item.value >= 0 ? '' : '('}{formatCurrency(Math.abs(item.value))}{item.value < 0 ? ')' : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-blue-50 rounded-lg p-4 text-center border border-blue-200">
            <div className={`text-2xl font-bold ${metric.color}`}>{metric.value}</div>
            <div className="text-sm text-blue-600">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Analysis Note */}
      <div className="mt-6 p-4 bg-slate-50 rounded-lg">
        <p className="text-sm text-slate-600">
          <strong>Note:</strong> P&L calculations are based on cash entries recorded in the system. 
          COGS is calculated from actual entries categorized as "COGS/COS". 
          Operating expenses include all outflow entries except COGS.
        </p>
      </div>
    </div>
  );
}
