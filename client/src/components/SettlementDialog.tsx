import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { formatCurrency } from "@/lib/utils";
import type { CreditEntry, AdvancePayment } from "@shared/schema";

const settlementSchema = z.object({
  settlementDate: z.date(),
  settlementAmount: z.string().min(1, "Settlement amount is required"),
  paymentMethod: z.string().optional(), // Optional for advance payments
});

type SettlementData = z.infer<typeof settlementSchema>;

interface SettlementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditEntry?: CreditEntry | null;
  advancePayment?: AdvancePayment | null;
  type?: 'credit' | 'advance';
  onSettlement: (data: {
    creditId?: number;
    advanceId?: number;
    settlementDate: Date;
    settlementAmount: number;
    paymentMethod: string;
  }) => void;
  isLoading?: boolean;
}

export function SettlementDialog({ 
  open, 
  onOpenChange, 
  creditEntry, 
  advancePayment,
  type = 'credit',
  onSettlement, 
  isLoading = false 
}: SettlementDialogProps) {
  const form = useForm<SettlementData>({
    resolver: zodResolver(settlementSchema),
    defaultValues: {
      settlementDate: new Date(),
      settlementAmount: "",
      paymentMethod: "",
    },
  });

  const remainingAmount = type === 'credit' && creditEntry ? 
    parseFloat(creditEntry.remainingAmount || creditEntry.amount) :
    type === 'advance' && advancePayment ?
    parseFloat(advancePayment.remainingAmount || advancePayment.amount) : 0;
  
  const entryData = type === 'credit' ? creditEntry : advancePayment;
  const entryType = type === 'credit' ? 'Credit Entry' : 'Advance Payment';

  const onSubmit = (data: SettlementData) => {
    if (!entryData) return;

    const settlementAmount = parseFloat(data.settlementAmount);
    
    if (settlementAmount > remainingAmount) {
      form.setError("settlementAmount", {
        type: "manual",
        message: `Settlement amount cannot exceed remaining amount (${formatCurrency(remainingAmount)})`
      });
      return;
    }

    if (type === 'credit' && creditEntry) {
      onSettlement({
        creditId: creditEntry.id,
        settlementDate: data.settlementDate,
        settlementAmount,
        paymentMethod: data.paymentMethod,
      });
    } else if (type === 'advance' && advancePayment) {
      onSettlement({
        advanceId: advancePayment.id,
        settlementDate: data.settlementDate,
        settlementAmount,
        paymentMethod: "None", // No payment method for advances - already paid
      });
    }
    
    form.reset();
    onOpenChange(false);
  };

  const handleFullPayment = () => {
    form.setValue("settlementAmount", remainingAmount.toString());
  };

  if (!entryData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            Settle {entryType}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="font-semibold text-slate-900 mb-2">{entryType} Details</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">{type === 'credit' ? 'Party:' : 'Company/Supplier:'}</span>
                <span className="font-medium">{entryData.customerSupplier}</span>
              </div>
              {type === 'advance' && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Category:</span>
                  <span className="font-medium">{advancePayment?.category}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Original Amount:</span>
                <span className="font-medium">{formatCurrency(parseFloat(entryData.amount))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Already Settled:</span>
                <span className="font-medium">{formatCurrency(parseFloat(entryData.settlementAmount || "0"))}</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-slate-600">Remaining Amount:</span>
                <span className="font-bold text-lg">{formatCurrency(remainingAmount)}</span>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="settlementDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Settlement Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {field.value ? format(field.value, "PPP") : "Select date"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="settlementAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Settlement Amount</FormLabel>
                    <div className="flex space-x-2">
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleFullPayment}
                        className="whitespace-nowrap"
                      >
                        Full Payment
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Only show payment method for credit entries, not advance payments */}
              {type === 'credit' && (
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Method</FormLabel>
                      <FormControl>
                        <select 
                          className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                        >
                          <option value="" disabled>Select payment method</option>
                          <option value="Cash">Cash</option>
                          <option value="UPI/Bank">UPI/Bank</option>
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isLoading}
                >
                  {isLoading ? "Processing..." : "Settle Payment"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}