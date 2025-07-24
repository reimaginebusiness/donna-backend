import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { 
  UserPlus, 
  Building2, 
  Phone, 
  Mail, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Users, 
  Target,
  Plus,
  Search,
  Filter,
  ExternalLink,
  Settings
} from "lucide-react";
import type { Lead, Client, OnboardingProfile, ActionItem } from "@shared/schema";
import { 
  OPERATIONAL_PROBLEMS, 
  DONNA_GOALS, 
  DEFAULT_IMPLEMENTATION_STAGES 
} from "@shared/schema";

export default function OnboardingTracker() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("acquisition");
  const [showAddLead, setShowAddLead] = useState(false);
  const [showAddClient, setShowAddClient] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Fetch CRM data
  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ["/api/leads"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/leads");
      return await res.json();
    },
  });

  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ["/api/clients"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/clients");
      return await res.json();
    },
  });

  const { data: onboardingProfiles = [], isLoading: onboardingLoading } = useQuery({
    queryKey: ["/api/onboarding"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/onboarding");
      return await res.json();
    },
  });

  // Add lead mutation
  const addLeadMutation = useMutation({
    mutationFn: async (leadData: any) => {
      const res = await apiRequest("POST", "/api/leads", leadData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      setShowAddLead(false);
      toast({
        title: "Lead added",
        description: "New lead has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add lead",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Convert lead to client mutation
  const convertLeadMutation = useMutation({
    mutationFn: async (leadId: string) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/convert`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Lead converted",
        description: "Lead has been successfully converted to a client.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Conversion failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="space-y-6">
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="acquisition">Acquisition Log</TabsTrigger>
          <TabsTrigger value="clients">Client Vault</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding Command</TabsTrigger>
        </TabsList>

        {/* Acquisition Log - Lead Management */}
        <TabsContent value="acquisition" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    Acquisition Log
                  </CardTitle>
                  <CardDescription>Track and manage potential customers through the lead acquisition process</CardDescription>
                </div>
                <Dialog open={showAddLead} onOpenChange={setShowAddLead}>
                  <DialogTrigger asChild>
                    <Button className="flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Add Lead
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Lead</DialogTitle>
                      <DialogDescription>Enter details for the new potential customer</DialogDescription>
                    </DialogHeader>
                    <AddLeadForm onSubmit={addLeadMutation.mutate} isLoading={addLeadMutation.isPending} />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {leadsLoading ? (
                <div>Loading leads...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Contact Person</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Interaction</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead: Lead) => (
                      <TableRow key={lead.id}>
                        <TableCell className="font-medium">{lead.businessName}</TableCell>
                        <TableCell>{lead.contactPerson}</TableCell>
                        <TableCell>{lead.contactPhone}</TableCell>
                        <TableCell>{lead.contactEmail || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{lead.source}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(lead.status)}>{lead.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {lead.lastInteractionDate 
                            ? new Date(lead.lastInteractionDate).toLocaleDateString()
                            : new Date(lead.createdAt).toLocaleDateString()
                          }
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => convertLeadMutation.mutate(lead.id)}
                              disabled={convertLeadMutation.isPending}
                            >
                              Convert to Client
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Client Vault - Customer Profiles */}
        <TabsContent value="clients" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Client Vault
                  </CardTitle>
                  <CardDescription>Comprehensive client management with operational context</CardDescription>
                </div>
                <Dialog open={showAddClient} onOpenChange={setShowAddClient}>
                  <DialogTrigger asChild>
                    <Button className="flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Add Client
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl">
                    <DialogHeader>
                      <DialogTitle>Add New Client</DialogTitle>
                      <DialogDescription>Create a comprehensive client profile</DialogDescription>
                    </DialogHeader>
                    <AddClientForm onSubmit={() => {}} isLoading={false} />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {clientsLoading ? (
                <div>Loading clients...</div>
              ) : clients.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No clients found. Convert leads or add clients manually.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {clients.map((client: Client) => (
                    <ClientCard key={client.id} client={client} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onboarding Command Center */}
        <TabsContent value="onboarding" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Onboarding Command Center
              </CardTitle>
              <CardDescription>Comprehensive onboarding workflow management with stage tracking</CardDescription>
            </CardHeader>
            <CardContent>
              {onboardingLoading ? (
                <div>Loading onboarding data...</div>
              ) : onboardingProfiles.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No active onboarding processes. Onboarding profiles will be created automatically when clients are added.
                </div>
              ) : (
                <div className="space-y-4">
                  {onboardingProfiles.map((profile: OnboardingProfile) => (
                    <OnboardingCard key={profile.clientId} profile={profile} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper Functions
function getStatusBadgeColor(status: string) {
  switch (status) {
    case "New": return "bg-blue-100 text-blue-800";
    case "Contacted": return "bg-yellow-100 text-yellow-800";
    case "Qualified": return "bg-green-100 text-green-800";
    case "Proposal Sent": return "bg-purple-100 text-purple-800";
    case "Lost": return "bg-red-100 text-red-800";
    default: return "bg-gray-100 text-gray-800";
  }
}

// Sub-components
function AddLeadForm({ onSubmit, isLoading }: { onSubmit: (data: any) => void; isLoading: boolean }) {
  const [formData, setFormData] = useState({
    businessName: "",
    contactPerson: "",
    contactPhone: "",
    contactEmail: "",
    source: "Website",
    status: "New",
    notes: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="businessName">Business Name *</Label>
          <Input
            id="businessName"
            value={formData.businessName}
            onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
            required
          />
        </div>
        <div>
          <Label htmlFor="contactPerson">Contact Person *</Label>
          <Input
            id="contactPerson"
            value={formData.contactPerson}
            onChange={(e) => setFormData(prev => ({ ...prev, contactPerson: e.target.value }))}
            required
          />
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="contactPhone">Phone *</Label>
          <Input
            id="contactPhone"
            value={formData.contactPhone}
            onChange={(e) => setFormData(prev => ({ ...prev, contactPhone: e.target.value }))}
            required
          />
        </div>
        <div>
          <Label htmlFor="contactEmail">Email</Label>
          <Input
            id="contactEmail"
            type="email"
            value={formData.contactEmail}
            onChange={(e) => setFormData(prev => ({ ...prev, contactEmail: e.target.value }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="source">Source</Label>
          <Select value={formData.source} onValueChange={(value) => setFormData(prev => ({ ...prev, source: value }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Website">Website</SelectItem>
              <SelectItem value="Referral">Referral</SelectItem>
              <SelectItem value="Cold Outreach">Cold Outreach</SelectItem>
              <SelectItem value="Social Media">Social Media</SelectItem>
              <SelectItem value="Event">Event</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New">New</SelectItem>
              <SelectItem value="Contacted">Contacted</SelectItem>
              <SelectItem value="Qualified">Qualified</SelectItem>
              <SelectItem value="Proposal Sent">Proposal Sent</SelectItem>
              <SelectItem value="Lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
          placeholder="Additional context about this lead..."
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Adding..." : "Add Lead"}
        </Button>
      </div>
    </form>
  );
}

function AddClientForm({ onSubmit, isLoading }: { onSubmit: (data: any) => void; isLoading: boolean }) {
  return (
    <div className="text-center py-8 text-muted-foreground">
      Client form will be implemented next
    </div>
  );
}

function ClientCard({ client }: { client: Client }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">{client.businessName}</h3>
          <Badge className={getCustomerStatusColor(client.customerStatus)}>
            {client.customerStatus}
          </Badge>
        </div>
        <div className="space-y-1 text-sm text-muted-foreground">
          <div>Type: {client.businessType}</div>
          <div>Plan: {client.subscriptionPlan}</div>
          <div>Contacts: {client.contacts.length}</div>
          {client.onboardingCompletionDate && (
            <div className="text-green-600 font-medium">
              Onboarding Complete
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingCard({ profile }: { profile: OnboardingProfile }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">{profile.clientId}</h3>
          <Badge className={getOnboardingStatusColor(profile.overallStatus)}>
            {profile.overallStatus}
          </Badge>
        </div>
        <div className="text-sm text-muted-foreground">
          Implementation stages and action items will be displayed here
        </div>
      </CardContent>
    </Card>
  );
}

function getCustomerStatusColor(status: string) {
  switch (status) {
    case "Active": return "bg-green-100 text-green-800";
    case "Inactive": return "bg-gray-100 text-gray-800";
    case "At Risk": return "bg-yellow-100 text-yellow-800";
    case "Churned": return "bg-red-100 text-red-800";
    default: return "bg-gray-100 text-gray-800";
  }
}

function getOnboardingStatusColor(status: string) {
  switch (status) {
    case "Not Started": return "bg-gray-100 text-gray-800";
    case "In Progress": return "bg-blue-100 text-blue-800";
    case "Completed": return "bg-green-100 text-green-800";
    case "On Hold": return "bg-yellow-100 text-yellow-800";
    default: return "bg-gray-100 text-gray-800";
  }
}