import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Trash2, UserPlus, Settings, User, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface StaffUser {
  id: string;
  username: string;
  email: string;
  role: string;
  businessRole: string;
  featureAccess: string[];
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

interface FeatureOption {
  id: string;
  label: string;
  description: string;
}

const AVAILABLE_FEATURES: FeatureOption[] = [
  { id: "daily-entries", label: "Daily Entries", description: "Record financial and inventory transactions" },
  { id: "stock-tracker", label: "Stock Tracker", description: "Manage inventory and stock levels" },
  { id: "cash-pulse", label: "Cash Pulse", description: "Monitor cash flow and payments" },
  { id: "profit-lens", label: "Profit Lens", description: "View profit analysis and financial metrics" },
  { id: "business-drivers", label: "Business Drivers", description: "Key performance indicators and metrics" },
  { id: "agent-dashboard", label: "Finance Agent", description: "AI-powered business insights" },
  { id: "ai-dashboards", label: "AI Dashboards", description: "Custom business intelligence dashboards" },
  { id: "generative-ai", label: "Generative AI", description: "AI content generation and business planning" }
];

export function StaffManagement() {
  const { user } = useAuth();
  const permissions = usePermissions();
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
  const [newStaff, setNewStaff] = useState({
    username: "",
    email: "",
    password: "",
    featureAccess: [] as string[]
  });

  // Fetch staff users for this company
  const { data: staffUsers = [], isLoading } = useQuery({
    queryKey: ["/api/staff-users"],
    enabled: permissions.isOwner
  });

  // Create staff user mutation
  const createStaffMutation = useMutation({
    mutationFn: async (staffData: typeof newStaff) => {
      const response = await apiRequest("/api/staff-users", {
        method: "POST",
        body: {
          ...staffData,
          role: "staff",
          businessRole: "staff",
          companyId: user?.companyId || user?.id,
          createdByOwner: user?.id
        }
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-users"] });
      setCreateDialogOpen(false);
      setNewStaff({ username: "", email: "", password: "", featureAccess: [] });
      toast({
        title: "Staff account created",
        description: "New staff member has been successfully added."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating staff account",
        description: error.message || "Failed to create staff account",
        variant: "destructive"
      });
    }
  });

  // Update staff permissions mutation
  const updatePermissionsMutation = useMutation({
    mutationFn: async ({ staffId, featureAccess }: { staffId: string; featureAccess: string[] }) => {
      const response = await apiRequest(`/api/staff-users/${staffId}/permissions`, {
        method: "PATCH",
        body: { featureAccess }
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-users"] });
      setEditingStaff(null);
      toast({
        title: "Permissions updated",
        description: "Staff member permissions have been updated successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating permissions",
        description: error.message || "Failed to update permissions",
        variant: "destructive"
      });
    }
  });

  // Delete staff user mutation
  const deleteStaffMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const response = await apiRequest(`/api/staff-users/${staffId}`, {
        method: "DELETE"
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff-users"] });
      toast({
        title: "Staff account removed",
        description: "Staff member has been successfully removed."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error removing staff account",
        description: error.message || "Failed to remove staff account",
        variant: "destructive"
      });
    }
  });

  const handleFeatureToggle = (featureId: string, checked: boolean) => {
    if (checked) {
      setNewStaff(prev => ({
        ...prev,
        featureAccess: [...prev.featureAccess, featureId]
      }));
    } else {
      setNewStaff(prev => ({
        ...prev,
        featureAccess: prev.featureAccess.filter(f => f !== featureId)
      }));
    }
  };

  const handleEditPermissions = (staff: StaffUser, featureId: string, checked: boolean) => {
    const updatedFeatures = checked 
      ? [...staff.featureAccess, featureId]
      : staff.featureAccess.filter(f => f !== featureId);
    
    updatePermissionsMutation.mutate({
      staffId: staff.id,
      featureAccess: updatedFeatures
    });
  };

  if (!permissions.isOwner) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">Only business owners can manage staff accounts.</p>
      </div>
    );
  }

  // Filter available features to only show what the owner has access to
  const ownerFeatures = user?.featureAccess || [];
  const availableFeaturesForStaff = AVAILABLE_FEATURES.filter(feature => 
    ownerFeatures.includes(feature.id)
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Staff Management</h2>
          <p className="text-gray-600">Create and manage staff accounts with custom feature access</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Add Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Staff Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={newStaff.username}
                    onChange={(e) => setNewStaff(prev => ({...prev, username: e.target.value}))}
                    placeholder="Enter username"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff(prev => ({...prev, email: e.target.value}))}
                    placeholder="Enter email address"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff(prev => ({...prev, password: e.target.value}))}
                  placeholder="Enter secure password"
                />
              </div>
              
              <div>
                <Label className="text-base font-medium">Feature Access</Label>
                <p className="text-sm text-gray-600 mb-3">Select which features this staff member can access</p>
                <div className="grid grid-cols-2 gap-3">
                  {availableFeaturesForStaff.map(feature => (
                    <div key={feature.id} className="flex items-start space-x-2 p-3 border rounded-lg">
                      <Checkbox
                        id={feature.id}
                        checked={newStaff.featureAccess.includes(feature.id)}
                        onCheckedChange={(checked) => handleFeatureToggle(feature.id, checked as boolean)}
                      />
                      <div className="flex-1">
                        <Label htmlFor={feature.id} className="text-sm font-medium cursor-pointer">
                          {feature.label}
                        </Label>
                        <p className="text-xs text-gray-500 mt-1">{feature.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => createStaffMutation.mutate(newStaff)}
                  disabled={createStaffMutation.isPending || !newStaff.username || !newStaff.email || !newStaff.password}
                >
                  {createStaffMutation.isPending ? "Creating..." : "Create Staff Account"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Staff Users List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">Loading staff members...</div>
        ) : staffUsers.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <User className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">No staff members yet</h3>
              <p className="text-gray-600 mb-4">Create staff accounts to give your team controlled access to specific features.</p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add First Staff Member
              </Button>
            </CardContent>
          </Card>
        ) : (
          staffUsers.map((staff: StaffUser) => (
            <Card key={staff.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {staff.username}
                      <Badge variant="secondary">Staff</Badge>
                    </CardTitle>
                    <CardDescription>{staff.email}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Settings className="h-4 w-4 mr-2" />
                          Manage Access
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Manage Feature Access - {staff.username}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 mt-4">
                          <div className="grid grid-cols-2 gap-3">
                            {availableFeaturesForStaff.map(feature => (
                              <div key={feature.id} className="flex items-start space-x-2 p-3 border rounded-lg">
                                <Checkbox
                                  id={`${staff.id}-${feature.id}`}
                                  checked={staff.featureAccess.includes(feature.id)}
                                  onCheckedChange={(checked) => handleEditPermissions(staff, feature.id, checked as boolean)}
                                />
                                <div className="flex-1">
                                  <Label htmlFor={`${staff.id}-${feature.id}`} className="text-sm font-medium cursor-pointer">
                                    {feature.label}
                                  </Label>
                                  <p className="text-xs text-gray-500 mt-1">{feature.description}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => deleteStaffMutation.mutate(staff.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <span className="text-sm font-medium text-gray-700">Access to:</span>
                  {staff.featureAccess.length === 0 ? (
                    <Badge variant="outline" className="text-red-600">No features assigned</Badge>
                  ) : (
                    staff.featureAccess.map(featureId => {
                      const feature = AVAILABLE_FEATURES.find(f => f.id === featureId);
                      return feature ? (
                        <Badge key={featureId} variant="outline">
                          {feature.label}
                        </Badge>
                      ) : null;
                    })
                  )}
                </div>
                <div className="mt-3 text-sm text-gray-500">
                  Created: {new Date(staff.createdAt).toLocaleDateString()}
                  {staff.lastLogin && (
                    <span> • Last login: {new Date(staff.lastLogin).toLocaleDateString()}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}