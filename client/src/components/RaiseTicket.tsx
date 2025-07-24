import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, AlertCircle, Bug, HelpCircle, Zap } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface RaiseTicketProps {
  onClose: () => void;
}

interface TicketData {
  subject: string;
  category: string;
  priority: string;
  description: string;
  userInfo: {
    username: string;
    email: string;
    companyName?: string;
  };
}

export default function RaiseTicket({ onClose }: RaiseTicketProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [ticket, setTicket] = useState({
    subject: "",
    category: "",
    priority: "medium",
    description: ""
  });

  // Submit ticket mutation
  const submitTicketMutation = useMutation({
    mutationFn: async (ticketData: TicketData) => {
      const response = await apiRequest("POST", "/api/support/tickets", ticketData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Your support ticket has been submitted successfully. We'll get back to you soon!",
      });
      setTicket({ subject: "", category: "", priority: "medium", description: "" });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit ticket. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmitTicket = () => {
    // Validation
    if (!ticket.subject || !ticket.category || !ticket.description) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (ticket.description.length < 10) {
      toast({
        title: "Error",
        description: "Please provide a more detailed description (at least 10 characters)",
        variant: "destructive",
      });
      return;
    }

    const ticketData: TicketData = {
      ...ticket,
      userInfo: {
        username: user?.username || "",
        email: user?.email || "",
        companyName: user?.companyName
      }
    };

    submitTicketMutation.mutate(ticketData);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "bug": return <Bug className="h-4 w-4" />;
      case "feature": return <Zap className="h-4 w-4" />;
      case "support": return <HelpCircle className="h-4 w-4" />;
      case "urgent": return <AlertCircle className="h-4 w-4" />;
      default: return <MessageSquare className="h-4 w-4" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      low: "secondary",
      medium: "default",
      high: "destructive"
    };
    return <Badge variant={variants[priority as keyof typeof variants] || "secondary"}>{priority}</Badge>;
  };

  return (
    <div className="space-y-6">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Raise Support Ticket
        </DialogTitle>
        <DialogDescription>
          Contact The Donna Admin team for assistance with any issues or questions
        </DialogDescription>
      </DialogHeader>

      {/* User Info Display */}
      <Card className="bg-blue-50">
        <CardContent className="pt-4">
          <div className="text-sm space-y-1">
            <p><strong>Account:</strong> {user?.username} ({user?.email})</p>
            {user?.companyName && <p><strong>Company:</strong> {user.companyName}</p>}
            <p><strong>Role:</strong> {user?.role}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ticket Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Subject */}
          <div>
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              value={ticket.subject}
              onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
              placeholder="Brief description of your issue"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {ticket.subject.length}/100 characters
            </p>
          </div>

          {/* Category and Priority - Mobile Responsive */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select value={ticket.category} onValueChange={(value) => setTicket({ ...ticket, category: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">
                    <div className="flex items-center gap-2">
                      <Bug className="h-4 w-4" />
                      Bug Report
                    </div>
                  </SelectItem>
                  <SelectItem value="feature">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Feature Request
                    </div>
                  </SelectItem>
                  <SelectItem value="support">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4" />
                      General Support
                    </div>
                  </SelectItem>
                  <SelectItem value="urgent">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Urgent Issue
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select value={ticket.priority} onValueChange={(value) => setTicket({ ...ticket, priority: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={ticket.description}
              onChange={(e) => setTicket({ ...ticket, description: e.target.value })}
              placeholder="Please provide detailed information about your issue, including steps to reproduce if it's a bug"
              rows={6}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {ticket.description.length}/1000 characters
            </p>
          </div>

          {/* Helpful Tips */}
          <div className="bg-yellow-50 p-3 rounded-lg">
            <p className="text-sm text-yellow-800 font-medium mb-2">💡 Tips for better support:</p>
            <ul className="text-xs text-yellow-700 space-y-1">
              <li>• Include specific error messages if any</li>
              <li>• Mention what you were trying to do when the issue occurred</li>
              <li>• Include screenshots if relevant (you can attach them in follow-up emails)</li>
              <li>• For bugs: provide steps to reproduce the issue</li>
            </ul>
          </div>

          {/* Action Buttons - Mobile Responsive */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              onClick={handleSubmitTicket}
              disabled={submitTicketMutation.isPending}
              className="flex-1 order-2 sm:order-1"
            >
              {submitTicketMutation.isPending ? "Submitting Ticket..." : "Submit Ticket"}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 order-1 sm:order-2"
            >
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Response Time Info */}
      <Card className="bg-green-50">
        <CardContent className="pt-4">
          <div className="text-sm text-green-800">
            <p className="font-medium mb-1">📞 Response Times</p>
            <ul className="space-y-1 text-xs">
              <li>• <strong>Urgent Issues:</strong> Within 2 hours</li>
              <li>• <strong>General Support:</strong> Within 24 hours</li>
              <li>• <strong>Feature Requests:</strong> Within 48 hours</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}