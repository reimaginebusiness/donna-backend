import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, User, DollarSign, Calendar as CalendarComponent } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import type { CreditEntry } from "@shared/schema";

const settlementFormSchema = z.object({
  settlementDate: z.date(),
  settlementAmount: z.number().min(0.01, "Settlement amount must be greater than 0"),
  paymentMethod: z.string().min(1, "Payment method is required"),
});

type SettlementFormData = z.infer<typeof settlementFormSchema>;

interface SettleCreditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditEntry: CreditEntry | null;
  onSettle: (data: { id: number; settlementDate: string; settlementAmount: number; paymentMethod: string }) => void;
  isLoading: boolean;
}

export function SettleCreditDialog({ 
  open, 
  onOpenChange, 
  creditEntry, 
  onSettle, 
  isLoading 
}: SettleCreditDialogProps) {
  const form = useForm<SettlementFormData>({
    resolver: zodResolver(settlementFormSchema),
    defaultValues: {
      settlementDate: new Date(),
      settlementAmount: 0,
      paymentMethod: "",
    },
  });

  // Reset form when dialog opens with new credit entry
  useState(() => {
    if (creditEntry && open) {
      form.reset({
        settlementDate: new Date(),
        settlementAmount: parseFloat(creditEntry.amount),
        paymentMethod: "",
      });
    }
  }, [creditEntry, open, form]);

  const onSubmit = (data: SettlementFormData) => {
    if (!creditEntry) return;

    onSettle({
      id: creditEntry.id,
      settlementDate: data.settlementDate.toISOString(),
      settlementAmount: data.settlementAmount,
      paymentMethod: data.paymentMethod,
    });
  };

  const handleClose = () => {
    form.reset();
    onOpenChange(false);
  };

  if (!creditEntry) return null;

  const isOverdue = new Date(creditEntry.dueDate) < new Date();
  const daysOverdue = isOverdue 
    ? Math.floor((new Date().getTime() - new Date(creditEntry.dueDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {creditEntry.creditType === "sale" ? "Settle Receivable" : "Settle Payable"}
          </DialogTitle>
          <DialogDescription>
            Record the settlement of this credit entry. This will update your cash flow.
          </DialogDescription>
        </DialogHeader>

        {/* Credit Entry Details */}
        <div className="bg-slate-50 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center text-sm text-slate-600 mb-1">
                <User className="w-4 h-4 mr-1" />
                {creditEntry.creditType === "sale" ? "Customer" : "Supplier"}
              </div>
              <p className="font-medium text-slate-900">{creditEntry.customerSupplier}</p>
            </div>
            <div>
              <div className="flex items-center text-sm text-slate-600 mb-1">
                <DollarSign className="w-4 h-4 mr-1" />
                Amount
              </div>
              <p className="font-medium text-slate-900">{formatCurrency(parseFloat(creditEntry.amount))}</p>
            </div>
            <div>
              <div className="flex items-center text-sm text-slate-600 mb-1">
                <CalendarComponent className="w-4 h-4 mr-1" />
                Due Date
              </div>
              <p className={`font-medium ${isOverdue ? 'text-red-600' : 'text-slate-900'}`}>
                {format(new Date(creditEntry.dueDate), "PPP")}
                {isOverdue && (
                  <span className="text-xs text-red-500 ml-2">
                    ({daysOverdue} days overdue)
                  </span>
                )}
              </p>
            </div>
          </div>
          {creditEntry.description && (
            <div className="mt-3 pt-3 border-t border-slate-200">
              <p className="text-sm text-slate-600">{creditEntry.description}</p>
            </div>
          )}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="settlementDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Settlement Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick settlement date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date > new Date()}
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
                  <FormLabel>Settlement Amount (₹)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                  {field.value !== parseFloat(creditEntry.amount) && (
                    <p className="text-sm text-amber-600">
                      Partial settlement: {formatCurrency(field.value)} of {formatCurrency(parseFloat(creditEntry.amount))}
                    </p>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Method</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Processing..." : "Settle Credit"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}