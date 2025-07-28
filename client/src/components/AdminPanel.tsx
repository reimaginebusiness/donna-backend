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
import FeatureAccessControl from "@/components/FeatureAccessControl";
import { Users, Building2, UserCheck, UserX, Plus, Settings, Clock, CheckCircle, AlertCircle, Shield, Search, Filter, ChevronUp, ChevronDown, Phone, Mail, MapPin, Target, Calendar, Edit, Trash2 } from "lucide-react";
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
  const [convertData, setConvertData] = useState({
    convertedDate: new Date().toISOString().split('T')[0], // Today's date
    email: '',
    features: [] as string[]
  });
  const [showEditClient, setShowEditClient] = useState<Client | null>(null);
  const [showFeaturesClient, setShowFeaturesClient] = useState<any | null>(null);
  const [clientEditData, setClientEditData] = useState({
    financialKnowledgeLevel: "",
    keyOperationalProblems: [] as string[],
    primaryDonnaGoals: [] as string[],
    personalBusinessNotes: ""
  });
  const [clientFeatures, setClientFeatures] = useState<string[]>([]);
  
  // Features Modal State
  const [showFeaturesModal, setShowFeaturesModal] = useState<any>(null);
  const [featuresForm, setFeaturesForm] = useState({
    features: [] as string[]
  });
  
  // User Feature Management State
  const [showUserFeatures, setShowUserFeatures] = useState<any>(null);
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
      const res = await apiRequest("/api/leads", { method: "GET" });
      return await res.json();
    },
  });

  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ["/api/clients"],
    queryFn: async () => {
      const res = await apiRequest("/api/clients", { method: "GET" });
      return await res.json();
    },
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await apiRequest("/api/admin/users", { method: "GET" });
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: user?.role === "admin"
  });

  // Add Lead mutation
  const addLeadMutation = useMutation({
    mutationFn: async (leadData: any) => {
      console.log("Creating lead with data:", leadData);
      const res = await apiRequest("/api/leads", {
        method: "POST",
        body: leadData,
      });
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
    mutationFn: async (conversionData: { leadId: string; convertedDate: string; email: string; features: string[] }) => {
      const res = await apiRequest(`/api/leads/${conversionData.leadId}/convert`, {
        method: "POST",
        body: {
          convertedDate: conversionData.convertedDate,
          email: conversionData.email,
          features: conversionData.features
        }
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Lead converted successfully",
        description: "Lead has been converted to client with selected features.",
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

  // Update Client mutation
  const updateClientMutation = useMutation({
    mutationFn: async ({ clientId, data }: { clientId: string; data: any }) => {
      const res = await apiRequest(`/api/clients/${clientId}`, {
        method: "PATCH",
        body: data,
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Client updated successfully",
        description: "Client information has been updated.",
      });
      setShowEditClient(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update client",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete Client mutation
  const deleteClientMutation = useMutation({
    mutationFn: async (clientId: string) => {
      const res = await apiRequest(`/api/clients/${clientId}`, {
        method: "DELETE",
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Client deleted successfully",
        description: "Client has been removed from the system.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete client",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Client status update function
  const updateClientStatus = async (clientId: string, newStatus: string) => {
    try {
      let finalStatus = newStatus;
      
      // If status is "Completed", move to Active clients (change status to "Active")
      if (newStatus === 'Completed') {
        finalStatus = 'Active';
      }
      
      const updateData = {
        status: finalStatus,
        ...(finalStatus === 'Active' && {
          trainingEndDate: new Date().toISOString(),
          activeDate: new Date().toISOString()
        })
      };
      
      await updateClientMutation.mutateAsync({ clientId, data: updateData });
      
      toast({
        title: "Status Updated",
        description: finalStatus === 'Active' 
          ? "Client moved to Active status and completed training!" 
          : `Client status updated to ${newStatus}`,
      });
    } catch (error) {
      console.error('Failed to update client status:', error);
    }
  };

  // Open edit client modal
  const openEditClientModal = (client: any) => {
    setShowEditClient(client);
    setClientEditData({
      financialKnowledgeLevel: client.financialKnowledgeLevel || '',
      keyOperationalProblems: client.keyOperationalProblems || [],
      primaryDonnaGoals: client.primaryDonnaGoals || [],
      personalBusinessNotes: client.personalBusinessNotes || ''
    });
  };

  // Open convert dialog with lead data
  const openConvertDialog = (lead: Lead) => {
    setShowConvertDialog(lead);
    setConvertData({
      convertedDate: new Date().toISOString().split('T')[0],
      email: lead.email || '',
      features: []
    });
  };

  // Convert lead to client with additional data
  const convertToClient = async () => {
    if (!showConvertDialog) return;
    
    await convertLeadMutation.mutateAsync({
      leadId: showConvertDialog.id,
      convertedDate: convertData.convertedDate,
      email: convertData.email,
      features: convertData.features
    });
  };

  // Handle feature selection in convert dialog
  const handleConvertFeatureChange = (feature: string, checked: boolean) => {
    setConvertData(prev => ({
      ...prev,
      features: checked 
        ? [...prev.features, feature]
        : prev.features.filter(f => f !== feature)
    }));
  };

  // Open features modal
  const openFeaturesModal = (client: any) => {
    setShowFeaturesClient(client);
    setClientFeatures(client.features || []);
  };

  // Handle checkbox changes for operational problems and goals
  const handleCheckboxChange = (field: 'keyOperationalProblems' | 'primaryDonnaGoals', value: string, checked: boolean) => {
    setClientEditData(prev => ({
      ...prev,
      [field]: checked 
        ? [...prev[field], value]
        : prev[field].filter(item => item !== value)
    }));
  };

  // Submit client edit form
  const handleClientEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditClient) return;
    
    await updateClientMutation.mutateAsync({
      clientId: showEditClient.id,
      data: clientEditData
    });
  };

  // Submit features form
  const handleFeaturesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showFeaturesClient) return;
    
    await updateClientMutation.mutateAsync({
      clientId: showFeaturesClient.id,
      data: { features: clientFeatures }
    });
    setShowFeaturesClient(null);
  };

  // Handle feature checkbox change
  const handleFeatureChange = (feature: string, checked: boolean) => {
    setClientFeatures(prev => 
      checked 
        ? [...prev, feature]
        : prev.filter(f => f !== feature)
    );
  };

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
            Leads ({leads?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="clients" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Onboarded Clients ({clients?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Active Clients ({users?.length || 0})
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
                <select 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-[180px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Status</option>
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Proposal Sent">Proposal Sent</option>
                  <option value="Lost">Lost</option>
                </select>
                <select 
                  value={sourceFilter} 
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="w-full sm:w-[180px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Sources</option>
                  <option value="Website">Website</option>
                  <option value="Referral">Referral</option>
                  <option value="Cold Outreach">Cold Outreach</option>
                  <option value="Social Media">Social Media</option>
                  <option value="Event">Event</option>
                  <option value="Other">Other</option>
                </select>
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
                            onClick={() => openConvertDialog(lead)}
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Client Vault
                  </CardTitle>
                  <CardDescription>
                    Manage clients through their onboarding and training journey
                  </CardDescription>
                </div>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add Client
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Client Statistics Dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Users className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Total Clients</p>
                        <p className="text-2xl font-bold">{clients?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Active</p>
                        <p className="text-2xl font-bold">
                          {clients?.filter((c: any) => c.status === 'Active').length || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center">
                      <div className="p-2 bg-yellow-100 rounded-lg">
                        <Clock className="h-4 w-4 text-yellow-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">In Training</p>
                        <p className="text-2xl font-bold">
                          {clients?.filter((c: any) => c.status === 'In Training').length || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">At Risk</p>
                        <p className="text-2xl font-bold">
                          {clients?.filter((c: any) => c.status === 'At Risk').length || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Client Table */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Primary Contact</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Features</TableHead>
                      <TableHead>Converted Date</TableHead>
                      <TableHead>No of Days</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clients && clients.length > 0 ? (
                      clients.map((client: any) => (
                        <TableRow key={client.id}>
                          <TableCell className="font-medium">
                            {client.businessName}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{client.primaryContactName}</div>
                              <div className="text-sm text-gray-500">{client.primaryContactEmail}</div>
                              {client.primaryContactPhone && (
                                <div className="text-sm text-gray-500">{client.primaryContactPhone}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <select
                              value={client.status || 'Not started'}
                              onChange={(e) => updateClientStatus(client.id, e.target.value)}
                              className="w-[150px] px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              <option value="Not started">Not started</option>
                              <option value="Under training">Under training</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openFeaturesModal(client)}
                              className="text-xs"
                            >
                              {client.features?.length || 0} features
                            </Button>
                          </TableCell>

                          <TableCell>
                            <div className="text-sm text-gray-900">
                              {client.convertedDate ? new Date(client.convertedDate).toLocaleDateString() : 'N/A'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-gray-900 font-medium">
                              {client.convertedDate ? 
                                Math.floor((new Date().getTime() - new Date(client.convertedDate).getTime()) / (1000 * 60 * 60 * 24)) 
                                : 0} days
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => openEditClientModal(client)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="text-red-600 hover:text-red-700"
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete ${client.businessName}? This action cannot be undone.`)) {
                                    deleteClientMutation.mutate(client.id);
                                  }
                                }}
                                disabled={deleteClientMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                          <div className="flex flex-col items-center justify-center">
                            <Building2 className="h-8 w-8 text-gray-400 mb-2" />
                            <p className="text-gray-500">No clients found</p>
                            <p className="text-sm text-gray-400">Convert leads to clients to get started</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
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
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setShowUserFeatures(user)}
                          >
                            Manage Features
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
                <select 
                  id="source"
                  value={newLeadData.source} 
                  onChange={(e) => setNewLeadData(prev => ({ ...prev, source: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="" disabled>Select source</option>
                  <option value="Website">Website</option>
                  <option value="Referral">Referral</option>
                  <option value="Cold Outreach">Cold Outreach</option>
                  <option value="Social Media">Social Media</option>
                  <option value="Event">Event</option>
                  <option value="Other">Other</option>
                </select>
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

      {/* Enhanced Convert to Client Dialog */}
      <Dialog open={!!showConvertDialog} onOpenChange={(open) => !open && setShowConvertDialog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Convert "{showConvertDialog?.businessName}" to Client</DialogTitle>
            <DialogDescription>
              Complete the client onboarding by setting the conversion date, email, and feature access.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={(e) => { e.preventDefault(); convertToClient(); }} className="space-y-6">
            {/* Conversion Date */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Conversion Date</label>
              <input
                type="date"
                value={convertData.convertedDate}
                onChange={(e) => setConvertData(prev => ({ ...prev, convertedDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Email for App Access</label>
              <input
                type="email"
                value={convertData.email}
                onChange={(e) => setConvertData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address for app access"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
              <p className="text-xs text-gray-500">This email will be used to send the app access link</p>
            </div>

            {/* Features Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Select Features for Client Access</label>
              <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4">
                {[
                  'Daily entries',
                  'Stock tracker', 
                  'Cash Pulse',
                  'Profit Lens',
                  'Business Drivers',
                  'Finance Agents',
                  'AI dashboards'
                ].map((feature) => (
                  <label key={feature} className="flex items-center space-x-3 cursor-pointer p-2 rounded hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={convertData.features.includes(feature)}
                      onChange={(e) => handleConvertFeatureChange(feature, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium">{feature}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500">Selected features: {convertData.features.length} of 7</p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowConvertDialog(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={convertLeadMutation.isPending || convertData.features.length === 0}
              >
                {convertLeadMutation.isPending ? "Converting..." : "Convert to Client"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={!!showEditClient} onOpenChange={(open) => !open && setShowEditClient(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Client Information</DialogTitle>
            <DialogDescription>
              Update {showEditClient?.businessName}'s operational context and training details
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleClientEditSubmit} className="space-y-6">
            {/* Financial Knowledge Level */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Financial Knowledge Level</Label>
              <select
                value={clientEditData.financialKnowledgeLevel}
                onChange={(e) => setClientEditData(prev => ({ ...prev, financialKnowledgeLevel: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select knowledge level</option>
                <option value="Beginner">Beginner - Little to no knowledge of margins/P&L</option>
                <option value="Intermediate">Intermediate - Some understanding, needs simplification</option>
                <option value="Advanced">Advanced - Familiar with financial terms</option>
              </select>
            </div>

            {/* Key Operational Problems */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Key Operational Problems</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  'Difficulty with Cash Flow Management',
                  'Manual Reporting',
                  'Inventory Tracking Issues',
                  'Customer Payment Delays',
                  'Expense Control Problems',
                  'Profit Margin Confusion',
                  'Stock Management Issues',
                  'Sales Tracking Difficulties'
                ].map((problem) => (
                  <label key={problem} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clientEditData.keyOperationalProblems.includes(problem)}
                      onChange={(e) => handleCheckboxChange('keyOperationalProblems', problem, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm">{problem}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Primary Donna Goals */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Primary Donna Goals</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  'Just Cash Pulse (cash tracking only)',
                  'P&L Clarity',
                  'Full Stock Management',
                  'Automate All Sales Recording',
                  'Improve Profit Margins',
                  'Reduce Wastage',
                  'Better Business Insights',
                  'Customer Management'
                ].map((goal) => (
                  <label key={goal} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clientEditData.primaryDonnaGoals.includes(goal)}
                      onChange={(e) => handleCheckboxChange('primaryDonnaGoals', goal, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm">{goal}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Personal & Business-Specific Notes */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Personal & Business-Specific Notes</Label>
              <textarea
                value={clientEditData.personalBusinessNotes}
                onChange={(e) => setClientEditData(prev => ({ ...prev, personalBusinessNotes: e.target.value }))}
                placeholder="Personal observations, unique business details, or specific historical context..."
                className="w-full h-32 p-3 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditClient(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateClientMutation.isPending}>
                {updateClientMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Features Modal */}
      <Dialog open={!!showFeaturesClient} onOpenChange={(open) => !open && setShowFeaturesClient(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Features for {showFeaturesClient?.businessName}</DialogTitle>
            <DialogDescription>
              Select the features this client will have access to in The Donna app
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleFeaturesSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {[
                'Daily entries',
                'Stock tracker', 
                'Cash Pulse',
                'Profit Lens',
                'Business Drivers',
                'Finance Agents',
                'AI dashboards'
              ].map((feature) => (
                <label key={feature} className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={clientFeatures.includes(feature)}
                    onChange={(e) => handleFeatureChange(feature, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium">{feature}</span>
                </label>
              ))}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowFeaturesClient(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateClientMutation.isPending}>
                {updateClientMutation.isPending ? "Saving..." : "Save Features"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* User Feature Management Dialog */}
      <Dialog open={!!showUserFeatures} onOpenChange={(open) => !open && setShowUserFeatures(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {showUserFeatures && (
            <FeatureAccessControl 
              user={showUserFeatures} 
              onClose={() => setShowUserFeatures(null)} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}