import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, ArrowDown, TrendingUp, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SettlementDialog } from "./SettlementDialog";
import { TransferDialog } from "./TransferDialog";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import type { CashEntry, CreditEntry, AdvancePayment } from "@shared/schema";
import { format } from "date-fns";

interface CashPulseProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function CashPulse({ onDateRangeChange }: CashPulseProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [settlementDialog, setSettlementDialog] = useState<{
    open: boolean;
    creditEntry: CreditEntry | null;
    advancePayment: AdvancePayment | null;
    type: 'credit' | 'advance';
  }>({
    open: false,
    creditEntry: null,
    advancePayment: null,
    type: 'credit',
  });

  const [transferDialogOpen, setTransferDialogOpen] = useState(false);

  // Initialize with current month to match DateRangeSelector "This Month"
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start, end };
  });

  // Separate date range for Settlement History
  const [settlementDateRange, setSettlementDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start, end };
  });

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);
  
  const { data: cashEntries = [] } = useQuery<CashEntry[]>({
    queryKey: ["/api/cash-entries"],
  });

  const { data: creditEntries = [] } = useQuery<CreditEntry[]>({
    queryKey: ["/api/credit-entries"],
  });

  const { data: advancePayments = [] } = useQuery<AdvancePayment[]>({
    queryKey: ["/api/advance-payments"],
  });

  // Filter data by selected date range for consistent calculations with Four Agents
  const filteredCashEntries = cashEntries.filter(entry => {
    if (!entry.date) return false;
    const entryDate = new Date(entry.date);
    return entryDate >= dateRange.start && entryDate <= dateRange.end;
  });

  const filteredCreditEntries = creditEntries.filter(entry => {
    if (!entry.date) return false;
    const entryDate = new Date(entry.date);
    return entryDate >= dateRange.start && entryDate <= dateRange.end;
  });

  const filteredAdvancePayments = advancePayments.filter(entry => {
    if (!entry.date) return false;
    const entryDate = new Date(entry.date);
    return entryDate >= dateRange.start && entryDate <= dateRange.end;
  });

  // Filter settlement entries by separate settlement date range
  const filteredSettlementEntries = cashEntries.filter(entry => {
    if (!entry.date) return false;
    const entryDate = new Date(entry.date);
    const isSettlement = entry.tag === 'credit-settlement' || entry.tag === 'advance-settlement';
    return isSettlement && entryDate >= settlementDateRange.start && entryDate <= settlementDateRange.end;
  });

  // Mutation for settling credit entries
  const settleCreditMutation = useMutation({
    mutationFn: async (data: { creditId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string }) => {
      const response = await apiRequest(
        `/api/credit-entries/${data.creditId}/settle`,
        {
          method: "POST",
          body: {
            settlementDate: data.settlementDate.toISOString(),
            settlementAmount: data.settlementAmount,
            paymentMethod: data.paymentMethod
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Settlement failed: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      toast({
        title: "Credit Settled",
        description: "The credit entry has been successfully settled and cash entry added."
      });
    },
    onError: (error) => {
      toast({
        title: "Settlement Failed",
        description: "Failed to settle the credit entry. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Mutation for settling advance payments
  const settleAdvanceMutation = useMutation({
    mutationFn: async (data: { advanceId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string }) => {
      const response = await apiRequest(
        `/api/advance-payments/${data.advanceId}/settle`,
        {
          method: "POST",
          body: {
            settlementDate: data.settlementDate.toISOString(),
            settlementAmount: data.settlementAmount,
            paymentMethod: data.paymentMethod
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Settlement failed: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/advance-payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      toast({
        title: "Advance Settled",
        description: "The advance payment has been successfully settled."
      });
    },
    onError: (error) => {
      toast({
        title: "Settlement Failed",
        description: "Failed to settle the advance payment. Please try again.",
        variant: "destructive"
      });
    }
  });

  // FIXED: Use filtered entries but exclude advance settlements from cash flow calculations
  // Advance settlements should NOT affect cash flow (they only affect P&L)
  const filteredEntries = filteredCashEntries.filter(entry => 
    !(entry.tag === 'advance-settlement' && entry.paymentMethod === 'Advance Settlement')
  );

  // Calculate cash flow metrics by payment method (using type field like business analytics)
  const calculateFlowByMethod = (entries: CashEntry[], type: "inflow" | "outflow") => {
    const filtered = entries.filter(entry => entry.type === type);
    
    // FIXED: Use Math.abs() for outflow amounts to handle negative values properly
    const getAmount = (entry: CashEntry) => type === "outflow" ? Math.abs(parseFloat(entry.amount.toString())) : parseFloat(entry.amount.toString());
    
    const cash = filtered
      .filter(entry => entry.paymentMethod === "Cash")
      .reduce((sum, entry) => sum + getAmount(entry), 0);
    
    const bank = filtered
      .filter(entry => 
        entry.paymentMethod === "Bank Transfer" || 
        entry.paymentMethod === "Online" || 
        entry.paymentMethod === "UPI" ||
        entry.paymentMethod === "UPI/Bank" || // Handle legacy entries
        entry.paymentMethod === "Credit Card"
      )
      .reduce((sum, entry) => sum + getAmount(entry), 0);
    
    const other = filtered
      .filter(entry => !["Cash", "Bank Transfer", "Online", "UPI", "UPI/Bank", "Credit Card"].includes(entry.paymentMethod))
      .reduce((sum, entry) => sum + getAmount(entry), 0);
    
    return { cash, bank, other, total: cash + bank + other };
  };

  // Calculate Cash and Bank balances with proper transfer logic
  const calculateCashBankBalances = (entries: CashEntry[]) => {
    // Separate financial entries and transfers
    const financialEntries = entries.filter(entry => entry.type !== "transfer");
    const transfers = entries.filter(entry => entry.type === "transfer");
    
    // Calculate Cash Deposited (inflow entries with Cash payment + Bank→Cash transfers)
    const cashInflowFromFinancial = financialEntries
      .filter(entry => entry.type === "inflow" && entry.paymentMethod === "Cash")
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const cashInflowFromTransfers = transfers
      .filter(transfer => transfer.transferFrom === "Bank" && transfer.transferTo === "Cash")
      .reduce((sum, transfer) => sum + Math.abs(parseFloat(transfer.amount.toString())), 0);
    
    const cashDeposited = cashInflowFromFinancial + cashInflowFromTransfers;
    
    // Calculate Cash Withdrawn (outflow entries with Cash payment + Cash→Bank transfers)
    const cashOutflowFromFinancial = Math.abs(
      financialEntries
        .filter(entry => entry.type === "outflow" && entry.paymentMethod === "Cash")
        .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0)
    );
    
    const cashOutflowFromTransfers = transfers
      .filter(transfer => transfer.transferFrom === "Cash" && transfer.transferTo === "Bank")
      .reduce((sum, transfer) => sum + Math.abs(parseFloat(transfer.amount.toString())), 0);
    
    const cashWithdrawn = cashOutflowFromFinancial + cashOutflowFromTransfers;
    
    // Calculate Bank Deposited (inflow entries with Bank payment + Cash→Bank transfers)
    const bankInflowFromFinancial = financialEntries
      .filter(entry => 
        entry.type === "inflow" && 
        (entry.paymentMethod === "Bank Transfer" || 
         entry.paymentMethod === "Online" || 
         entry.paymentMethod === "UPI" ||
         entry.paymentMethod === "UPI/Bank" || 
         entry.paymentMethod === "Credit Card")
      )
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const bankInflowFromTransfers = transfers
      .filter(transfer => transfer.transferFrom === "Cash" && transfer.transferTo === "Bank")
      .reduce((sum, transfer) => sum + Math.abs(parseFloat(transfer.amount.toString())), 0);
    
    const bankDeposited = bankInflowFromFinancial + bankInflowFromTransfers;
    
    // Calculate Bank Withdrawn (outflow entries with Bank payment + Bank→Cash transfers)
    const bankOutflowFromFinancial = Math.abs(
      financialEntries
        .filter(entry => 
          entry.type === "outflow" && 
          (entry.paymentMethod === "Bank Transfer" || 
           entry.paymentMethod === "Online" || 
           entry.paymentMethod === "UPI" ||
           entry.paymentMethod === "UPI/Bank" || 
           entry.paymentMethod === "Credit Card")
        )
        .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0)
    );
    
    const bankOutflowFromTransfers = transfers
      .filter(transfer => transfer.transferFrom === "Bank" && transfer.transferTo === "Cash")
      .reduce((sum, transfer) => sum + Math.abs(parseFloat(transfer.amount.toString())), 0);
    
    const bankWithdrawn = bankOutflowFromFinancial + bankOutflowFromTransfers;
    
    // Calculate final balances
    const cashBalance = cashDeposited - cashWithdrawn;
    const bankBalance = bankDeposited - bankWithdrawn;
    

    
    return {
      cashDeposited,
      cashWithdrawn,
      cashBalance,
      bankDeposited,
      bankWithdrawn,
      bankBalance
    };
  };

  // Exclude transfers from overall cash flow calculations (transfers don't affect business cash flow)
  const nonTransferEntries = filteredEntries.filter(entry => entry.type !== "transfer");
  
  const inflow = calculateFlowByMethod(nonTransferEntries, "inflow");
  const outflow = calculateFlowByMethod(nonTransferEntries, "outflow");
  const cashBankBalances = calculateCashBankBalances(filteredEntries);
  
  // Overall business cash flow calculations (excludes internal transfers)
  const cashInflow = inflow.total;
  const cashOutflow = outflow.total;
  const netCashFlow = cashInflow - cashOutflow;

  // FIXED: Calculate receivables and payables from filtered credit entries with proper remaining balance check
  // Receivables: Sales category entries (money owed to us) with remaining balance > 0
  const receivables = filteredCreditEntries.filter(entry => {
    const remainingAmount = parseFloat(entry.remainingAmount || entry.amount || "0");
    return entry.category === "Sales" && !entry.isSettled && remainingAmount > 0;
  }).map(entry => {
    const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
    
    // Use entry.date as the due date (simplified approach)
    let entryDate;
    try {
      entryDate = entry.date ? new Date(entry.date) : new Date();
      // Check if the date is valid
      if (isNaN(entryDate.getTime())) {
        entryDate = new Date();
      }
    } catch (e) {
      entryDate = new Date();
    }
    
    return {
      id: entry.id,
      company: entry.customerSupplier,
      invoice: `INV-${entry.id}`,
      amount: remainingAmount,
      originalAmount: parseFloat(entry.amount),
      dueDate: format(entryDate, "MMM dd, yyyy"),
      status: entryDate < new Date() ? "overdue" : "pending",
      creditEntry: entry
    };
  });

  // FIXED: Payables: COGS, Operating Expenses, Assets, Others category entries (money we owe) with remaining balance > 0
  const payables = filteredCreditEntries.filter(entry => {
    const remainingAmount = parseFloat(entry.remainingAmount || entry.amount || "0");
    return ["COGS", "Operating Expenses", "Assets", "Others"].includes(entry.category) && !entry.isSettled && remainingAmount > 0;
  }).map(entry => {
    const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
    
    // Use entry.date as the due date (simplified approach)
    let entryDate;
    try {
      entryDate = entry.date ? new Date(entry.date) : new Date();
      // Check if the date is valid
      if (isNaN(entryDate.getTime())) {
        entryDate = new Date();
      }
    } catch (e) {
      entryDate = new Date();
    }
    
    return {
      id: entry.id,
      company: entry.customerSupplier,
      bill: `BILL-${entry.id}`,
      amount: remainingAmount,
      originalAmount: parseFloat(entry.amount),
      dueDate: format(entryDate, "MMM dd, yyyy"),
      status: entryDate < new Date() ? "overdue" : "pending",
      creditEntry: entry
    };
  });

  // Calculate outstanding advances
  const outstandingAdvances = filteredAdvancePayments.filter(advance => 
    !advance.isSettled
  ).map(advance => {
    const remainingAmount = parseFloat(advance.remainingAmount || advance.amount);
    
    let entryDate;
    try {
      entryDate = advance.date ? new Date(advance.date) : new Date();
      if (isNaN(entryDate.getTime())) {
        entryDate = new Date();
      }
    } catch (e) {
      entryDate = new Date();
    }
    
    return {
      id: advance.id,
      company: advance.customerSupplier || 'N/A',
      reference: `ADV-${advance.id}`,
      amount: remainingAmount,
      originalAmount: parseFloat(advance.amount),
      date: format(entryDate, "MMM dd, yyyy"),
      category: advance.category,
      advancePayment: advance
    };
  });

  // Handle opening settlement dialog for credit entries
  const handleOpenSettlement = (creditEntry: CreditEntry) => {
    setSettlementDialog({
      open: true,
      creditEntry,
      advancePayment: null,
      type: 'credit'
    });
  };

  // Handle opening settlement dialog for advance payments
  const handleOpenAdvanceSettlement = (advancePayment: AdvancePayment) => {
    setSettlementDialog({
      open: true,
      creditEntry: null,
      advancePayment,
      type: 'advance'
    });
  };

  // Handle settlement from dialog
  const handleSettlement = (data: { creditId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string }) => {
    settleCreditMutation.mutate(data);
  };

  // Handle advance settlement from dialog
  const handleAdvanceSettlement = (data: { advanceId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string }) => {
    settleAdvanceMutation.mutate(data);
  };

  // Mutation for deleting cash entries (settlements)
  const deleteCashEntryMutation = useMutation({
    mutationFn: async (entryId: number) => {
      const response = await apiRequest(`/api/cash-entries/${entryId}`, {
        method: "DELETE"
      });
      
      if (!response.ok) {
        throw new Error(`Delete failed: ${response.statusText}`);
      }
      
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/credit-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/advance-payments"] });
      toast({
        title: "Settlement Deleted",
        description: "The settlement entry has been successfully deleted."
      });
    },
    onError: (error) => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the settlement entry. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handle deleting settlement entries
  const handleDeleteSettlement = (entryId: number) => {
    if (confirm("Are you sure you want to delete this settlement? This action cannot be undone.")) {
      deleteCashEntryMutation.mutate(entryId);
    }
  };

  // Handle editing settlement entries (placeholder for now)
  const handleEditSettlement = (entryId: number) => {
    toast({
      title: "Edit Settlement",
      description: "Edit functionality will be implemented in the next update.",
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Cash Pulse</h2>
          <p className="text-slate-600">Monitor your cash flow in real-time</p>
        </div>
        <div className="bg-white border rounded-lg p-4 md:min-w-[300px]">
          <h3 className="text-sm font-medium text-slate-900 mb-3">Select Period</h3>
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
          />
        </div>
      </div>

      {/* Cash Flow Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 font-medium">Cash Inflow</p>
              <p className="text-3xl font-bold text-green-900">{formatCurrency(cashInflow)}</p>
              <p className="text-sm text-green-600">Selected period</p>
            </div>
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <ArrowUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-red-50 rounded-lg p-6 border border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-600 font-medium">Cash Outflow</p>
              <p className="text-3xl font-bold text-red-900">{formatCurrency(cashOutflow)}</p>
              <p className="text-sm text-red-600">Selected period</p>
            </div>
            <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
              <ArrowDown className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-600 font-medium">Net Cash Flow</p>
              <p className={`text-3xl font-bold ${netCashFlow >= 0 ? 'text-blue-900' : 'text-red-900'}`}>
                {netCashFlow >= 0 ? '+' : ''}{formatCurrency(netCashFlow)}
              </p>
              <p className="text-sm text-blue-600">Selected period</p>
            </div>
            <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>



      {/* Receivables, Payables & Advances */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Pending collection</h3>
          <div className="space-y-3">
            {receivables.length === 0 ? (
              <p className="text-sm text-slate-500">No outstanding receivables</p>
            ) : (
              receivables.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.company}</p>
                    <p className="text-sm text-slate-600">
                      {item.invoice} • Due: {item.dueDate}
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <p className="font-bold text-slate-900 text-sm sm:text-base">{formatCurrency(item.amount)}</p>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleOpenSettlement(item.creditEntry)}
                      disabled={settleCreditMutation.isPending}
                      className="text-xs sm:text-sm text-green-600 hover:text-green-800 px-2 py-1 h-auto min-h-0"
                    >
                      {settleCreditMutation.isPending ? "Processing..." : "Mark as paid"}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Pending bills</h3>
          <div className="space-y-3">
            {payables.length === 0 ? (
              <p className="text-sm text-slate-500">No outstanding payables</p>
            ) : (
              payables.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.company}</p>
                    <p className="text-sm text-slate-600">
                      {item.bill} • Due: {item.dueDate}
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <p className="font-bold text-slate-900 text-sm sm:text-base">{formatCurrency(item.amount)}</p>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleOpenSettlement(item.creditEntry)}
                      disabled={settleCreditMutation.isPending}
                      className="text-xs sm:text-sm text-red-600 hover:text-red-800 px-2 py-1 h-auto min-h-0"
                    >
                      {settleCreditMutation.isPending ? "Processing..." : "Pay Now"}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Advances</h3>
          <div className="space-y-3">
            {outstandingAdvances.length === 0 ? (
              <p className="text-sm text-slate-500">No outstanding advances</p>
            ) : (
              outstandingAdvances.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.company}</p>
                    <p className="text-sm text-slate-600">
                      {item.reference} • {item.category} • {item.date}
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <p className="font-bold text-slate-900 text-sm sm:text-base">{formatCurrency(item.amount)}</p>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleOpenAdvanceSettlement(item.advancePayment)}
                      disabled={settleAdvanceMutation.isPending}
                      className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 px-2 py-1 h-auto min-h-0"
                    >
                      {settleAdvanceMutation.isPending ? "Processing..." : "Settle"}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Cash vs Bank Breakdown</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Cash Transactions */}
          <div className="bg-white border rounded-lg p-6">
            <h4 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
              💵 Cash in Hand
            </h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-green-700">Cash Deposited</span>
                <span className="text-base sm:text-lg font-bold text-green-900">{formatCurrency(cashBankBalances.cashDeposited)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-sm font-medium text-red-700">Cash Withdrawn</span>
                <span className="text-base sm:text-lg font-bold text-red-900">{formatCurrency(cashBankBalances.cashWithdrawn)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 border-t rounded-lg">
                <span className="text-sm font-medium text-slate-700">Cash Balance</span>
                <span className={`text-base sm:text-lg font-bold ${cashBankBalances.cashBalance >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                  {cashBankBalances.cashBalance >= 0 ? '+' : ''}{formatCurrency(cashBankBalances.cashBalance)}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button 
                onClick={() => setTransferDialogOpen(true)}
                variant="outline" 
                className="w-full"
              >
                Transfer
              </Button>
            </div>
          </div>

          {/* Bank Transactions */}
          <div className="bg-white border rounded-lg p-6">
            <h4 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
              🏦 Cash at Bank
            </h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-green-700">Bank Deposited</span>
                <span className="text-base sm:text-lg font-bold text-green-900">{formatCurrency(cashBankBalances.bankDeposited)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-sm font-medium text-red-700">Bank Withdrawn</span>
                <span className="text-base sm:text-lg font-bold text-red-900">{formatCurrency(cashBankBalances.bankWithdrawn)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 border-t rounded-lg">
                <span className="text-sm font-medium text-slate-700">Bank Balance</span>
                <span className={`text-base sm:text-lg font-bold ${cashBankBalances.bankBalance >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                  {cashBankBalances.bankBalance >= 0 ? '+' : ''}{formatCurrency(cashBankBalances.bankBalance)}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button 
                onClick={() => setTransferDialogOpen(true)}
                variant="outline" 
                className="w-full"
              >
                Transfer
              </Button>
            </div>
          </div>
        </div>
        
        {/* Summary Row */}
        {(inflow.other > 0 || outflow.other > 0) && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <span className="text-sm font-medium text-amber-700">Other Payment Methods</span>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-sm">
                <span className="text-green-700">Inflow: {formatCurrency(inflow.other)}</span>
                <span className="text-red-700">Outflow: {formatCurrency(outflow.other)}</span>
                <span className="font-bold text-amber-800">
                  Net: {formatCurrency(inflow.other - outflow.other)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Recent Settlements Section */}
      <div className="mt-8 bg-white border rounded-lg p-6">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Settlement History</h3>
            <p className="text-sm text-slate-600 mt-1">Recent settlement transactions from pending collections, bills, and advances</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <DateRangeSelector
              value={settlementDateRange}
              onChange={setSettlementDateRange}
              className="w-full sm:w-auto"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // Export settlement data as CSV using filtered settlement entries
                const settlementData = filteredSettlementEntries
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map(entry => ({
                  Date: format(new Date(entry.date), "yyyy-MM-dd"),
                  Type: entry.tag === 'credit-settlement' ? 'Credit Settlement' : 'Advance Settlement',
                  Description: entry.description || 'Settlement',
                  Amount: parseFloat(entry.amount.toString()),
                  PaymentMethod: entry.paymentMethod || 'N/A'
                }));
                
                const csv = [
                  Object.keys(settlementData[0] || {}).join(','),
                  ...settlementData.map(row => Object.values(row).join(','))
                ].join('\n');
                
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `settlement-history-${format(new Date(), 'yyyy-MM-dd')}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                
                toast({
                  title: "Export Complete",
                  description: "Settlement history has been exported as CSV."
                });
              }}
              className="text-xs"
            >
              📊 Export CSV
            </Button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 uppercase tracking-wide">DATE</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 uppercase tracking-wide">TYPE</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 uppercase tracking-wide">DESCRIPTION</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-slate-600 uppercase tracking-wide">AMOUNT</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-slate-600 uppercase tracking-wide">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {/* Credit Settlements */}
              {filteredSettlementEntries
                .filter(entry => entry.tag === 'credit-settlement')
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, 10) // Show last 10 settlements
                .map((entry, index) => (
                  <tr key={`credit-${entry.id}-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {format(new Date(entry.date), "MMM dd, yyyy")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Credit Settlement
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {entry.description || 'Credit settlement'}
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium">
                      <span className={parseFloat(entry.amount.toString()) >= 0 ? "text-green-600" : "text-red-600"}>
                        {parseFloat(entry.amount.toString()) >= 0 ? '+' : ''}{formatCurrency(Math.abs(parseFloat(entry.amount.toString())))}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-blue-600 hover:text-blue-700"
                          onClick={() => handleEditSettlement(entry.id)}
                        >
                          ✏️
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDeleteSettlement(entry.id)}
                          disabled={deleteCashEntryMutation.isPending}
                        >
                          🗑️
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              
              {/* Advance Settlements */}
              {filteredSettlementEntries
                .filter(entry => entry.tag === 'advance-settlement')
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, 10) // Show last 10 settlements
                .map((entry, index) => (
                  <tr key={`advance-${entry.id}-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {format(new Date(entry.date), "MMM dd, yyyy")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        Advance Settlement
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {entry.description || 'Advance settlement'}
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium">
                      <span className={parseFloat(entry.amount.toString()) >= 0 ? "text-green-600" : "text-red-600"}>
                        {parseFloat(entry.amount.toString()) >= 0 ? '+' : ''}{formatCurrency(Math.abs(parseFloat(entry.amount.toString())))}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-blue-600 hover:text-blue-700"
                          onClick={() => handleEditSettlement(entry.id)}
                        >
                          ✏️
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDeleteSettlement(entry.id)}
                          disabled={deleteCashEntryMutation.isPending}
                        >
                          🗑️
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              
              {/* All Settlement Entries - Combined and Sorted */}
              {filteredSettlementEntries
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, 20) // Show last 20 settlements total
                .length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-sm text-slate-500">
                    No settlements found for selected period.<br />
                    <span className="text-xs text-slate-400">Settlement entries from pending collections, bills, and advances will appear here once transactions are settled.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Settlement Dialog */}
      <SettlementDialog
        open={settlementDialog.open}
        onOpenChange={(open) => setSettlementDialog({ 
          open, 
          creditEntry: null, 
          advancePayment: null, 
          type: 'credit' 
        })}
        creditEntry={settlementDialog.creditEntry}
        advancePayment={settlementDialog.advancePayment}
        type={settlementDialog.type}
        onSettlement={(data: any) => {
          if (settlementDialog.type === 'credit') {
            handleSettlement(data as { creditId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string });
          } else {
            handleAdvanceSettlement(data as { advanceId: number; settlementDate: Date; settlementAmount: number; paymentMethod: string });
          }
        }}
        isLoading={settlementDialog.type === 'credit' ? settleCreditMutation.isPending : settleAdvanceMutation.isPending}
      />

      {/* Transfer Dialog */}
      <TransferDialog
        open={transferDialogOpen}
        onClose={() => setTransferDialogOpen(false)}
      />
    </div>
  );
}
