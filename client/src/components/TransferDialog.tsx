import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeftRight, Calendar } from "lucide-react";

interface TransferDialogProps {
  open: boolean;
  onClose: () => void;
}

export function TransferDialog({ open, onClose }: TransferDialogProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    from: '',
    to: '',
    amount: '',
    notes: ''
  });

  const transferMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Create two cash entries for the transfer
      const transferEntry = {
        type: 'transfer',
        amount: parseFloat(data.amount),
        category: 'Transfer',
        description: data.notes || `Transfer from ${data.from} to ${data.to}`,
        paymentMethod: data.from === 'Cash' ? 'Cash' : 'Bank Transfer',
        date: new Date(data.date).toISOString(),
        transferFrom: data.from,
        transferTo: data.to
      };

      const response = await apiRequest("/api/cash-entries/transfer", {
        method: "POST",
        body: JSON.stringify({
          amount: parseFloat(data.amount),
          transferFrom: data.from,
          transferTo: data.to,
          date: data.date,
          notes: data.notes
        })
      });
      
      if (!response.ok) {
        throw new Error(`Transfer failed: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cash-entries"] });
      toast({
        title: "Transfer Completed",
        description: `Successfully transferred ₹${formData.amount} from ${formData.from} to ${formData.to}`
      });
      handleClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Transfer Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleFromChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      from: value,
      to: value === 'Cash' ? 'Bank' : 'Cash' // Auto-set opposite
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.from || !formData.to || !formData.amount) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    if (formData.from === formData.to) {
      toast({
        title: "Validation Error", 
        description: "From and To cannot be the same",
        variant: "destructive"
      });
      return;
    }

    if (parseFloat(formData.amount) <= 0) {
      toast({
        title: "Validation Error",
        description: "Amount must be a positive number",
        variant: "destructive"
      });
      return;
    }

    transferMutation.mutate(formData);
  };

  const handleClose = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      from: '',
      to: '',
      amount: '',
      notes: ''
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5" />
            Transfer Funds
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="date" className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Date
            </Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData(prev => ({...prev, date: e.target.value}))}
              required
            />
          </div>

          {/* From */}
          <div className="space-y-2">
            <Label htmlFor="from">From</Label>
            <Select value={formData.from} onValueChange={handleFromChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="Bank">Bank</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* To */}
          <div className="space-y-2">
            <Label htmlFor="to">To</Label>
            <Select value={formData.to} onValueChange={(value) => setFormData(prev => ({...prev, to: value}))} disabled={!formData.from}>
              <SelectTrigger>
                <SelectValue placeholder={formData.from ? `Auto-selected: ${formData.to}` : "Select From first"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="Bank">Bank</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({...prev, amount: e.target.value}))}
              required
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="e.g., Petty cash withdrawal"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({...prev, notes: e.target.value}))}
              rows={2}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={transferMutation.isPending}
              className="min-w-[100px]"
            >
              {transferMutation.isPending ? "Processing..." : "Transfer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}