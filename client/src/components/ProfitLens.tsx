import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import { Package, TrendingDown, TrendingUp } from "lucide-react";
import { format } from "date-fns";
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

  // Initialize with current month to match DateRangeSelector "This Month"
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
  // IMPORTANT: Exclude advance-payment entries (they affect Cash Pulse but NOT Profit Lens until settled)
  const filteredEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    const isInDateRange = entryDate >= dateRange.start && entryDate <= dateRange.end;
    const isAdvancePayment = entry.tag === 'advance-payment';
    return isInDateRange && !isAdvancePayment; // Exclude advance payments, include advance settlements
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

  // FIXED: Calculate actual COGS from cash entries (excluding settlements) + credit entries + profit-impact-only settlements
  const cashCOGS = filteredEntries
    .filter(entry => {
      const amount = parseFloat(entry.amount.toString());
      const isCogsCategory = entry.category === "COGS" || entry.category === "COGS/COS" || entry.category === "Cost of Goods Sold";
      const isSettlement = entry.tag === "credit-settlement";
      const isOutflow = entry.type === "outflow" || amount < 0;
      const isProfitImpactOnly = entry.type === "profit-impact-only";
      
      // Include regular outflow COGS but EXCLUDE settlement entries, include profit-impact-only advance settlements
      return ((isOutflow && isCogsCategory && !isSettlement) || (isProfitImpactOnly && isCogsCategory));
    })
    .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

  const creditCOGS = filteredCreditEntries
    .filter(entry => entry.category === "COGS" || entry.category === "Cost of Goods Sold")
    .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

  const cogs = cashCOGS + creditCOGS;
  
  const grossProfit = sales - cogs;
  
  // FIXED: Calculate operating expenses from cash entries (excluding settlements) + credit entries + profit-impact-only settlements
  const cashOperatingExpenses = filteredEntries
    .filter(entry => {
      const amount = parseFloat(entry.amount.toString());
      const isOperatingExpenseCategory = ["Operating Expenses", "Assets", "Others"].includes(entry.category);
      const isGeneralExpenseCategory = !["COGS", "COGS/COS", "Cost of Goods Sold", "Revenue", "Sales", "Settlement"].includes(entry.category);
      const isSettlement = entry.tag === "credit-settlement";
      const isOutflow = entry.type === "outflow" || amount < 0;
      const isProfitImpactOnly = entry.type === "profit-impact-only";
      
      // Include regular outflow expenses but EXCLUDE settlement entries, include profit-impact-only advance settlements
      return ((isOutflow && (isOperatingExpenseCategory || isGeneralExpenseCategory) && !isSettlement) || 
             (isProfitImpactOnly && (isOperatingExpenseCategory || isGeneralExpenseCategory)));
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-blue-50 rounded-lg p-3 sm:p-4 text-center border border-blue-200">
            <div className={`text-lg sm:text-2xl font-bold ${metric.color}`}>{metric.value}</div>
            <div className="text-xs sm:text-sm text-blue-600">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Expense Breakdown by Category */}
      <div className="mt-6 mb-6">
        <div className="bg-white border rounded-lg p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 sm:mb-6">Top Expense Breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            
            {/* Top 5 COGS */}
            {(() => {
              const cogsEntries = [...filteredEntries.filter(entry => {
                const amount = parseFloat(entry.amount.toString());
                return amount < 0 && (entry.category === "COGS" || entry.category === "COGS/COS");
              }), ...filteredCreditEntries.filter(entry => entry.category === "COGS")]
                .map(entry => ({
                  ...entry,
                  amount: 'creditType' in entry ? parseFloat(entry.amount.toString()) : Math.abs(parseFloat(entry.amount.toString()))
                }))
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 5);
              
              const cogsTotal = cogsEntries.reduce((sum, entry) => sum + entry.amount, 0);
              
              return (
                <div className="bg-orange-50 p-4 sm:p-5 rounded-xl border border-orange-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-base sm:text-lg font-semibold text-orange-800">Cost of Goods Sold</h4>
                      <p className="text-xl sm:text-2xl font-bold text-orange-900 mt-1">{formatCurrency(cogsTotal)}</p>
                    </div>
                    <Package className="h-6 w-6 sm:h-8 sm:w-8 text-orange-600" />
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-orange-700 border-b border-orange-200 pb-2">Top 5 COGS Items:</p>
                    {cogsEntries.length === 0 ? (
                      <p className="text-sm text-orange-600 italic">No COGS entries for this period</p>
                    ) : (
                      cogsEntries.map((entry, index) => (
                        <div key={index} className="flex items-center py-2 px-2 sm:px-3 bg-white rounded-lg border border-orange-100">
                          <div className="flex-1 min-w-0 pr-2 sm:pr-3">
                            <p className="text-xs sm:text-sm font-medium text-slate-900 truncate max-w-full">
                              {(entry.description || 'Stock purchase').length > 20
                                ? `${(entry.description || 'Stock purchase').substring(0, 20)}...` 
                                : (entry.description || 'Stock purchase')}
                            </p>
                            <p className="text-xs text-orange-600">
                              {format(new Date(entry.date), 'MMM dd')}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs sm:text-sm font-bold text-orange-900">
                              {formatCurrency(entry.amount)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Top 5 Other Expenses */}
            {(() => {
              const otherExpenses = [...filteredEntries.filter(entry => {
                const amount = parseFloat(entry.amount.toString());
                return amount < 0 && entry.category !== "COGS" && entry.category !== "COGS/COS";
              }), ...filteredCreditEntries.filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))]
                .map(entry => ({
                  ...entry,
                  amount: 'creditType' in entry ? parseFloat(entry.amount.toString()) : Math.abs(parseFloat(entry.amount.toString()))
                }))
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 5);
              
              const otherTotal = otherExpenses.reduce((sum, entry) => sum + entry.amount, 0);
              
              return (
                <div className="bg-red-50 p-5 rounded-xl border border-red-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-red-800">Other Expenses</h4>
                      <p className="text-2xl font-bold text-red-900 mt-1">{formatCurrency(otherTotal)}</p>
                    </div>
                    <TrendingDown className="h-8 w-8 text-red-600" />
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-red-700 border-b border-red-200 pb-2">Top 5 Other Expenses:</p>
                    {otherExpenses.length === 0 ? (
                      <p className="text-sm text-red-600 italic">No other expenses for this period</p>
                    ) : (
                      otherExpenses.map((entry, index) => (
                        <div key={index} className="flex items-center py-2 px-3 bg-white rounded-lg border border-red-100">
                          <div className="flex-1 min-w-0 pr-3">
                            <p className="text-sm font-medium text-slate-900 truncate max-w-full">
                              {(entry.description || entry.category).length > 25 
                                ? `${(entry.description || entry.category).substring(0, 25)}...` 
                                : (entry.description || entry.category)}
                            </p>
                            <p className="text-xs text-red-600">
                              {format(new Date(entry.date), 'MMM dd, yyyy')}
                            </p>
                          </div>
                          <div className="w-20 text-right flex-shrink-0">
                            <p className="text-sm font-bold text-red-900">
                              {formatCurrency(entry.amount)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Top 5 Sales */}
            {(() => {
              const salesEntries = [...filteredEntries.filter(entry => {
                const amount = parseFloat(entry.amount.toString());
                return amount > 0 && (entry.category === "Revenue" || entry.category === "Sales");
              }), ...filteredCreditEntries.filter(entry => entry.category === "Sales")]
                .map(entry => ({
                  ...entry,
                  amount: parseFloat(entry.amount.toString())
                }))
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 5);
              
              return (
                <div className="bg-green-50 p-5 rounded-xl border border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-green-800">Total Sales</h4>
                      <p className="text-2xl font-bold text-green-900 mt-1">{formatCurrency(sales)}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-green-700 border-b border-green-200 pb-2">Top 5 Sales:</p>
                    {salesEntries.length === 0 ? (
                      <p className="text-sm text-green-600 italic">No sales entries for this period</p>
                    ) : (
                      salesEntries.map((entry, index) => (
                        <div key={index} className="flex items-center py-2 px-3 bg-white rounded-lg border border-green-100">
                          <div className="flex-1 min-w-0 pr-3">
                            <p className="text-sm font-medium text-slate-900 truncate max-w-full">
                              {(entry.description || 'Sales transaction').length > 25 
                                ? `${(entry.description || 'Sales transaction').substring(0, 25)}...` 
                                : (entry.description || 'Sales transaction')}
                            </p>
                            <p className="text-xs text-green-600">
                              {format(new Date(entry.date), 'MMM dd, yyyy')}
                            </p>
                          </div>
                          <div className="w-20 text-right flex-shrink-0">
                            <p className="text-sm font-bold text-green-900">
                              {formatCurrency(entry.amount)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Analysis Note */}
      <div className="mt-6 p-4 bg-slate-50 rounded-lg">
        <p className="text-sm text-slate-600">
          <strong>Note:</strong> P&L calculations are based on cash and credit entries recorded in the system. 
          COGS includes both cash outflows and credit purchases categorized as "COGS". 
          Operating expenses include all other business expenses for the selected period.
        </p>
      </div>
    </div>
  );
}
