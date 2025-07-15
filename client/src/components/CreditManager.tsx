import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar, DollarSign, User, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";
import { AddCreditDialog } from "./AddCreditDialog";
import { SettleCreditDialog } from "./SettleCreditDialog";
import type { CreditEntry } from "@shared/schema";

export function CreditManager() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [settleDialogOpen, setSettleDialogOpen] = useState(false);
  const [selectedCredit, setSelectedCredit] = useState<CreditEntry | null>(null);
  const queryClient = useQueryClient();

  const { data: creditEntries = [], isLoading } = useQuery<CreditEntry[]>({
    queryKey: ["/api/credit-entries"],
  });

  const settleCreditMutation = useMutation({
    mutationFn: async (data: { id: number; settlementDate: string; settlementAmount: number; paymentMethod: string }) => {
      const response = await apiRequest("POST", `/api/credit-entries/${data.id}/settle`, {
        settlementDate: data.settlementDate,
        settlementAmount: data.settlementAmount,
        paymentMethod: data.paymentMethod,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-entries"] });
      setSettleDialogOpen(false);
      setSelectedCredit(null);
    },
  });

  const receivables = creditEntries.filter(entry => entry.creditType === 'sale' && !entry.isSettled);
  const payables = creditEntries.filter(entry => entry.creditType === 'purchase' && !entry.isSettled);

  const totalReceivables = receivables.reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
  const totalPayables = payables.reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const handleSettleCredit = (credit: CreditEntry) => {
    setSelectedCredit(credit);
    setSettleDialogOpen(true);
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  const getDaysOverdue = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);
    if (due >= today) return 0;
    return Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Credit Management</h2>
          <p className="text-slate-600">Track sales & purchase credits with smart settlement</p>
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Credit Entry
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-green-600">
              <DollarSign className="w-5 h-5 mr-2" />
              Total Receivables
            </CardTitle>
            <CardDescription>Outstanding customer payments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900">{formatCurrency(totalReceivables)}</div>
            <p className="text-sm text-green-600 mt-1">{receivables.length} outstanding entries</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-red-600">
              <DollarSign className="w-5 h-5 mr-2" />
              Total Payables
            </CardTitle>
            <CardDescription>Outstanding supplier payments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-900">{formatCurrency(totalPayables)}</div>
            <p className="text-sm text-red-600 mt-1">{payables.length} outstanding entries</p>
          </CardContent>
        </Card>
      </div>

      {/* Outstanding Entries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receivables */}
        <Card>
          <CardHeader>
            <CardTitle className="text-green-600">Outstanding Receivables</CardTitle>
            <CardDescription>Customer payments due</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {receivables.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">No outstanding receivables</p>
              ) : (
                receivables.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      isOverdue(entry.dueDate) 
                        ? "bg-red-50 border-red-200" 
                        : "bg-green-50 border-green-200"
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-slate-900">{entry.customerSupplier}</p>
                        {isOverdue(entry.dueDate) && (
                          <Badge variant="destructive" className="text-xs">
                            {getDaysOverdue(entry.dueDate)} days overdue
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-slate-600 mb-2">
                        <Calendar className="w-4 h-4 mr-1" />
                        Due: {new Date(entry.dueDate).toLocaleDateString()}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-green-900">{formatCurrency(parseFloat(entry.amount))}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSettleCredit(entry)}
                          className="text-green-600 hover:text-green-800"
                        >
                          Settle
                        </Button>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-slate-500 mt-1">{entry.description}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Payables */}
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Outstanding Payables</CardTitle>
            <CardDescription>Supplier payments due</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {payables.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">No outstanding payables</p>
              ) : (
                payables.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      isOverdue(entry.dueDate) 
                        ? "bg-red-50 border-red-200" 
                        : "bg-orange-50 border-orange-200"
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-slate-900">{entry.customerSupplier}</p>
                        {isOverdue(entry.dueDate) && (
                          <Badge variant="destructive" className="text-xs">
                            {getDaysOverdue(entry.dueDate)} days overdue
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-slate-600 mb-2">
                        <Calendar className="w-4 h-4 mr-1" />
                        Due: {new Date(entry.dueDate).toLocaleDateString()}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-red-900">{formatCurrency(parseFloat(entry.amount))}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSettleCredit(entry)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Pay
                        </Button>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-slate-500 mt-1">{entry.description}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddCreditDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
      />
      
      <SettleCreditDialog
        open={settleDialogOpen}
        onOpenChange={setSettleDialogOpen}
        creditEntry={selectedCredit}
        onSettle={(data) => settleCreditMutation.mutate(data)}
        isLoading={settleCreditMutation.isPending}
      />
    </div>
  );
}