import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Users, Building2, UserCheck, UserX, Plus, Settings, Clock, CheckCircle, AlertCircle, Shield, Search, Filter, ChevronUp, ChevronDown, Phone, Mail, MapPin, Target, Calendar } from "lucide-react";
import type { User, Lead, Client, OnboardingProfile } from "@shared/schema";

// Helper functions for status badges
const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case "New": return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
    case "Contacted": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
    case "Qualified": return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    case "Proposal Sent": return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
    case "Lost": return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    case "Inactive": return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    case "At Risk": return "bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400";
    case "Churned": return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
  }
};

const getSourceBadgeColor = (source: string) => {
  switch (source) {
    case "Website": return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
    case "Referral": return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    case "Cold Outreach": return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
    case "Social Media": return "bg-pink-100 text-pink-800 dark:bg-pink-900/20 dark:text-pink-400";
    case "Event": return "bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
  }
};

export default function AdminPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("leads");
  
  // Lead management state
  const [showAddLead, setShowAddLead] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState<Lead | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [sortField, setSortField] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  
  // Form state for Add Lead dialog
  const [newLeadData, setNewLeadData] = useState({
    businessName: "",
    contactPerson: "",
    contactPhone: "",
    contactEmail: "",
    source: "",
    notes: ""
  });

  // Debug function to check dropdown values
  console.log("Current form state:", newLeadData);
  console.log("Status filter:", statusFilter);
  console.log("Source filter:", sourceFilter);

  // Only show admin panel for admin users
  if (user?.role !== "admin") {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-semibold text-gray-600">Access Denied</h2>
        <p className="text-gray-500 mt-2">Admin privileges required to access this panel.</p>
      </div>
    );
  }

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

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/users");
      return await res.json();
    },
  });

  // Add Lead mutation
  const addLeadMutation = useMutation({
    mutationFn: async (leadData: any) => {
      const res = await apiRequest("POST", "/api/leads", leadData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({
        title: "Lead added successfully",
        description: "New lead has been added to the acquisition log.",
      });
      setShowAddLead(false);
      // Reset form
      setNewLeadData({
        businessName: "",
        contactPerson: "",
        contactPhone: "",
        contactEmail: "",
        source: "",
        notes: ""
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Convert Lead to Client mutation
  const convertLeadMutation = useMutation({
    mutationFn: async (leadId: string) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/convert`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Lead converted successfully",
        description: "Lead has been converted to client.",
      });
      setShowConvertDialog(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to convert lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter and sort leads
  const filteredLeads = leads
    .filter((lead: any) => {
      const matchesSearch = searchTerm === "" || 
        lead.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.contactPhone.includes(searchTerm) ||
        (lead.contactEmail && lead.contactEmail.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = statusFilter === "All" || lead.status === statusFilter;
      const matchesSource = sourceFilter === "All" || lead.source === sourceFilter;
      
      return matchesSearch && matchesStatus && matchesSource;
    })
    .sort((a: any, b: any) => {
      if (!sortField) return 0;
      
      let aValue = a[sortField as keyof Lead];
      let bValue = b[sortField as keyof Lead];
      
      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortableHeader = ({ field, children }: { field: string; children: React.ReactNode }) => (
    <TableHead 
      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800" 
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {children}
        {sortField === field && (
          sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
        )}
      </div>
    </TableHead>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Admin Panel</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage leads, clients, and user accounts</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="leads" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Leads
          </TabsTrigger>
          <TabsTrigger value="clients" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Onboarded Clients
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Active Users
          </TabsTrigger>
        </TabsList>

        {/* LEADS TAB - Acquisition Log */}
        <TabsContent value="leads" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Acquisition Log
                  </CardTitle>
                  <CardDescription>
                    Track and manage potential customers through the lead acquisition process
                  </CardDescription>
                </div>
                <Button onClick={() => setShowAddLead(true)} className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add Lead
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Search and Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search by business name, contact person, phone, or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={(value) => {
                  console.log("Status filter changed:", value);
                  setStatusFilter(value);
                }}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent position="popper" className="z-50">
                    <SelectItem value="All">All Status</SelectItem>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Qualified">Qualified</SelectItem>
                    <SelectItem value="Proposal Sent">Proposal Sent</SelectItem>
                    <SelectItem value="Lost">Lost</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sourceFilter} onValueChange={(value) => {
                  console.log("Source filter changed:", value);
                  setSourceFilter(value);
                }}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filter by source" />
                  </SelectTrigger>
                  <SelectContent position="popper" className="z-50">
                    <SelectItem value="All">All Sources</SelectItem>
                    <SelectItem value="Website">Website</SelectItem>
                    <SelectItem value="Referral">Referral</SelectItem>
                    <SelectItem value="Cold Outreach">Cold Outreach</SelectItem>
                    <SelectItem value="Social Media">Social Media</SelectItem>
                    <SelectItem value="Event">Event</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Leads Table */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableHeader field="businessName">Business Name</SortableHeader>
                      <SortableHeader field="contactPerson">Contact Person</SortableHeader>
                      <TableHead>Phone</TableHead>
                      <TableHead>Email</TableHead>
                      <SortableHeader field="source">Source</SortableHeader>
                      <SortableHeader field="status">Status</SortableHeader>
                      <SortableHeader field="lastInteractionDate">Last Interaction</SortableHeader>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLeads.map((lead: any) => (
                      <TableRow key={lead.id}>
                        <TableCell className="font-medium">{lead.businessName}</TableCell>
                        <TableCell>{lead.contactPerson}</TableCell>
                        <TableCell>{lead.contactPhone}</TableCell>
                        <TableCell>{lead.contactEmail || "-"}</TableCell>
                        <TableCell>
                          <Badge className={getSourceBadgeColor(lead.source)}>
                            {lead.source}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(lead.status)}>
                            {lead.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {lead.lastInteractionDate ? 
                            new Date(lead.lastInteractionDate).toLocaleDateString() : 
                            "Never"
                          }
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowConvertDialog(lead)}
                            disabled={lead.status === "Lost"}
                          >
                            Convert to Client
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {filteredLeads.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  {leads.length === 0 ? "No leads found. Add your first lead to get started." : "No leads match your current filters."}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* CLIENTS TAB - Onboarded Clients */}
        <TabsContent value="clients" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Onboarded Clients
              </CardTitle>
              <CardDescription>
                Manage converted clients and their onboarding status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Business Type</TableHead>
                      <TableHead>Subscription</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Completion Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clients.map((client: any) => (
                      <TableRow key={client.id}>
                        <TableCell className="font-medium">{client.businessName}</TableCell>
                        <TableCell>{client.businessType}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{client.subscriptionPlan}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(client.customerStatus)}>
                            {client.customerStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {client.onboardingCompletionDate ? 
                            new Date(client.onboardingCompletionDate).toLocaleDateString() : 
                            "Pending"
                          }
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {clients.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No clients found. Convert leads to see them here.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* USERS TAB - Active Users */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Active Users
              </CardTitle>
              <CardDescription>
                Manage user accounts and access permissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user: any) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === 'admin' ? 'destructive' : 'default'}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={user.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Lead Dialog */}
      <Dialog open={showAddLead} onOpenChange={(open) => {
        setShowAddLead(open);
        if (!open) {
          // Reset form when dialog is closed
          setNewLeadData({
            businessName: "",
            contactPerson: "",
            contactPhone: "",
            contactEmail: "",
            source: "",
            notes: ""
          });
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Lead</DialogTitle>
            <DialogDescription>
              Add a new potential customer to the acquisition log
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!newLeadData.source) {
              toast({
                title: "Source Required",
                description: "Please select a source for the lead.",
                variant: "destructive",
              });
              return;
            }
            const leadData = {
              businessName: newLeadData.businessName,
              contactPerson: newLeadData.contactPerson,
              contactPhone: newLeadData.contactPhone,
              contactEmail: newLeadData.contactEmail || undefined,
              source: newLeadData.source,
              status: 'New',
              notes: newLeadData.notes || undefined
            };
            addLeadMutation.mutate(leadData);
          }}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="businessName">Business Name *</Label>
                <Input 
                  id="businessName" 
                  value={newLeadData.businessName}
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, businessName: e.target.value }))}
                  required 
                />
              </div>
              <div>
                <Label htmlFor="contactPerson">Contact Person *</Label>
                <Input 
                  id="contactPerson" 
                  value={newLeadData.contactPerson}
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, contactPerson: e.target.value }))}
                  required 
                />
              </div>
              <div>
                <Label htmlFor="contactPhone">Phone Number *</Label>
                <Input 
                  id="contactPhone" 
                  value={newLeadData.contactPhone}
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, contactPhone: e.target.value }))}
                  required 
                />
              </div>
              <div>
                <Label htmlFor="contactEmail">Email (Optional)</Label>
                <Input 
                  id="contactEmail" 
                  type="email"
                  value={newLeadData.contactEmail}
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, contactEmail: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="source">Source *</Label>
                <Select 
                  value={newLeadData.source} 
                  onValueChange={(value) => {
                    console.log("Source selected:", value);
                    setNewLeadData(prev => ({ ...prev, source: value }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent position="popper" className="z-50" side="bottom">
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
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Input 
                  id="notes" 
                  value={newLeadData.notes}
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => {
                setShowAddLead(false);
                // Reset form
                setNewLeadData({
                  businessName: "",
                  contactPerson: "",
                  contactPhone: "",
                  contactEmail: "",
                  source: "",
                  notes: ""
                });
              }}>
                Cancel
              </Button>
              <Button type="submit" disabled={addLeadMutation.isPending}>
                {addLeadMutation.isPending ? "Adding..." : "Add Lead"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Convert Lead Dialog */}
      <Dialog open={!!showConvertDialog} onOpenChange={() => setShowConvertDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Convert Lead to Client</DialogTitle>
            <DialogDescription>
              Convert "{showConvertDialog?.businessName}" from lead to client?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              This will move the lead to your client list and mark them as ready for onboarding.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConvertDialog(null)}>
              Cancel
            </Button>
            <Button 
              onClick={() => showConvertDialog && convertLeadMutation.mutate(showConvertDialog.id)}
              disabled={convertLeadMutation.isPending}
            >
              {convertLeadMutation.isPending ? "Converting..." : "Convert to Client"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}