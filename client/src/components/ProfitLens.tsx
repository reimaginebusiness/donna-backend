import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import type { CashEntry, CreditEntry } from "@shared/schema";

interface ProfitLensProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function ProfitLens({ onDateRangeChange }: ProfitLensProps) {
  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: creditEntries = [] } = useQuery<CreditEntry[]>({
    queryKey: ["/api/credit-entries"],
  });

  // Initialize with current month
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

  // Filter entries based on selected date range
  const filteredEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= dateRange.start && entryDate <= dateRange.end;
  });

  const filteredCreditEntries = creditEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= dateRange.start && entryDate <= dateRange.end;
  });

  // Calculate sales from both cash and credit entries
  const cashSales = filteredEntries
    .filter(entry => {
      const amount = parseFloat(entry.amount.toString());
      return amount > 0 && (entry.category === "Revenue" || entry.category === "Sales");
    })
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const creditSales = filteredCreditEntries
    .filter(entry => entry.category === "Sales")
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const sales = cashSales + creditSales;

  const totalInflow = filteredEntries
    .filter(entry => parseFloat(entry.amount.toString()) > 0)
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const totalOutflow = filteredEntries
    .filter(entry => parseFloat(entry.amount.toString()) < 0)
    .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

  // Calculate actual COGS from both cash and credit entries
  const cashCOGS = filteredEntries
    .filter(entry => {
      const amount = parseFloat(entry.amount.toString());
      return amount < 0 && (entry.category === "COGS" || entry.category === "COGS/COS");
    })
    .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

  const creditCOGS = filteredCreditEntries
    .filter(entry => entry.category === "COGS")
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const cogs = cashCOGS + creditCOGS;
  
  const grossProfit = sales - cogs;
  
  // Calculate operating expenses from both cash and credit entries (excluding COGS)
  const cashOperatingExpenses = filteredEntries
    .filter(entry => {
      const amount = parseFloat(entry.amount.toString());
      return amount < 0 && entry.category !== "COGS" && entry.category !== "COGS/COS";
    })
    .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

  const creditOperatingExpenses = filteredCreditEntries
    .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const operatingExpenses = cashOperatingExpenses + creditOperatingExpenses;
  const netProfit = grossProfit - operatingExpenses;

  // Calculate financial ratios
  const netProfitMargin = sales > 0 ? (netProfit / sales) * 100 : 0;
  const grossMargin = sales > 0 ? (grossProfit / sales) * 100 : 0;
  
  // Calculate Cash Flow Ratio (Cash Inflows / Cash Outflows)
  const cashFlowRatio = totalOutflow > 0 ? (totalInflow / totalOutflow) : 0;
  
  // Calculate Sales Per Day (for the selected period)
  const daysDifference = Math.max(1, Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24)));
  const salesPerDay = sales / daysDifference;

  const financialData = [
    { label: "Sales", value: sales, color: "text-green-600" },
    { label: "Cost of Goods Sold", value: -cogs, color: "text-red-600" },
    { label: "Gross Profit", value: grossProfit, color: "text-blue-600" },
    { label: "Operating Expenses", value: -operatingExpenses, color: "text-red-600" },
    { label: "Net Profit", value: netProfit, color: netProfit >= 0 ? "text-green-600" : "text-red-600", isFinal: true },
  ];

  const metrics = [
    { label: "Gross Margin", value: `${grossMargin.toFixed(1)}%`, color: "text-green-900" },
    { label: "Net Profit Margin", value: `${netProfitMargin.toFixed(1)}%`, color: "text-blue-900" },
    { label: "Cash Flow Ratio", value: cashFlowRatio.toFixed(2), color: "text-purple-900" },
    { label: "Daily Sales", value: `${formatCurrency(salesPerDay)}`, color: "text-orange-900" },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Profit Lens</h2>
          <p className="text-slate-600">Financial analysis and P&L statements</p>
        </div>
        <div className="bg-white border rounded-lg p-4 md:min-w-[300px]">
          <h3 className="text-sm font-medium text-slate-900 mb-3">Select Period</h3>
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
          />
        </div>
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
