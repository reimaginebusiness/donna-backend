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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Users, Building2, UserCheck, UserX, Plus, Settings, Clock, CheckCircle, AlertCircle, Shield } from "lucide-react";
import type { User, BusinessProfile, FeatureName } from "@shared/schema";
import { FEATURE_DISPLAY_NAMES } from "@shared/schema";
import FeatureAccessControl from "./FeatureAccessControl";

export default function AdminPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showFeatureAccess, setShowFeatureAccess] = useState<User | null>(null);

  // Only show admin panel for admin users
  if (user?.role !== "admin") {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-semibold text-gray-600">Access Denied</h2>
        <p className="text-gray-500 mt-2">Admin privileges required to access this panel.</p>
      </div>
    );
  }

  // Fetch all users
  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/users");
      return await res.json();
    },
  });

  // Fetch business profiles
  const { data: businessProfiles = [], isLoading: profilesLoading } = useQuery({
    queryKey: ["/api/business-profiles"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/business-profiles");
      return await res.json();
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<User> }) => {
      const res = await apiRequest("PUT", `/api/admin/users/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "User updated",
        description: "User information has been updated successfully.",
      });
      setSelectedUser(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/admin/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "User deleted",
        description: "User has been removed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUserUpdate = (userData: Partial<User>) => {
    if (selectedUser) {
      updateUserMutation.mutate({ id: selectedUser.id, data: userData });
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin": return "bg-red-100 text-red-800";
      case "business_user": return "bg-blue-100 text-blue-800";
      case "viewer": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getOnboardingStatus = (profile: BusinessProfile) => {
    switch (profile.onboardingStatus) {
      case "completed": return { icon: CheckCircle, color: "text-green-600", label: "Completed" };
      case "in_progress": return { icon: Clock, color: "text-blue-600", label: "In Progress" };
      case "blocked": return { icon: AlertCircle, color: "text-red-600", label: "Blocked" };
      default: return { icon: Clock, color: "text-gray-600", label: "Not Started" };
    }
  };

  const createSampleData = async () => {
    try {
      // Sample business profiles data based on requirements
      const sampleProfiles = [
        {
          businessName: "Donald's Fresh Market",
          businessType: "retail",
          contactPerson: "Donald",
          businessTraits: JSON.stringify(["manual_register", "excel_user", "price_sensitive"]),
          pricingKnowledge: "basic",
          cashControlLevel: "basic",
          receivablesTracking: "manual",
          onboardingStatus: "in_progress",
          onboardingNotes: "Traditional business owner, needs guidance on digital tools"
        },
        {
          businessName: "Khraw Engineering Works",
          businessType: "manufacturing",
          contactPerson: "Khraw",
          businessTraits: JSON.stringify(["technical_background", "detail_oriented", "cost_conscious"]),
          pricingKnowledge: "advanced",
          cashControlLevel: "good",
          receivablesTracking: "digital",
          onboardingStatus: "completed",
          onboardingNotes: "Tech-savvy user, quick adoption of new features"
        },
        {
          businessName: "Babit Fashion Boutique",
          businessType: "retail",
          contactPerson: "Babit",
          businessTraits: JSON.stringify(["fashion_focused", "customer_service_oriented", "social_media_active"]),
          pricingKnowledge: "basic",
          cashControlLevel: "good",
          receivablesTracking: "manual",
          onboardingStatus: "not_started",
          onboardingNotes: "Fashion retailer, interested in customer analytics"
        }
      ];

      // Create sample profiles if they don't exist
      for (const profile of sampleProfiles) {
        await apiRequest("POST", "/api/business-profiles", profile);
      }

      queryClient.invalidateQueries({ queryKey: ["/api/business-profiles"] });
      toast({
        title: "Sample data created",
        description: "Sample business profiles have been added for testing.",
      });
    } catch (error) {
      toast({
        title: "Failed to create sample data",
        description: "There was an error creating the sample profiles.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-gray-600 mt-1">Manage users, business profiles, and system settings</p>
        </div>
        <Button onClick={createSampleData} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Sample Data
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="flex items-center p-6">
            <Users className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <div className="text-2xl font-bold">{users.length}</div>
              <div className="text-gray-600">Total Users</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Building2 className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <div className="text-2xl font-bold">{businessProfiles.length}</div>
              <div className="text-gray-600">Business Profiles</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <UserCheck className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <div className="text-2xl font-bold">
                {users.filter((u: User) => u.isActive).length}
              </div>
              <div className="text-gray-600">Active Users</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="businesses">Business Profiles</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding Tracker</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage user accounts and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div>Loading users...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Feature Access</TableHead>
                      <TableHead>Last Login</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user: User) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge className={getRoleBadgeColor(user.role)}>{user.role}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? "default" : "secondary"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {user.featureAccess ? `${user.featureAccess.length} features` : "Default"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : "Never"}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => setSelectedUser(user)}
                                >
                                  Edit
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Edit User</DialogTitle>
                                  <DialogDescription>Update user information and permissions</DialogDescription>
                                </DialogHeader>
                                {selectedUser && (
                                  <UserEditForm 
                                    user={selectedUser} 
                                    onUpdate={handleUserUpdate}
                                    isLoading={updateUserMutation.isPending}
                                  />
                                )}
                              </DialogContent>
                            </Dialog>
                            
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => setShowFeatureAccess(user)}
                                >
                                  <Shield className="h-4 w-4 mr-1" />
                                  Features
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                  <DialogTitle>Feature Access Control</DialogTitle>
                                  <DialogDescription>Manage feature permissions for {user.username}</DialogDescription>
                                </DialogHeader>
                                {showFeatureAccess && (
                                  <FeatureAccessControl 
                                    user={showFeatureAccess} 
                                    onClose={() => setShowFeatureAccess(null)}
                                  />
                                )}
                              </DialogContent>
                            </Dialog>
                            
                            {user.id !== user.id && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteUserMutation.mutate(user.id)}
                                disabled={deleteUserMutation.isPending}
                              >
                                Delete
                              </Button>
                            )}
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

        <TabsContent value="businesses" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Business Profiles</CardTitle>
              <CardDescription>Overview of all business profiles in the system</CardDescription>
            </CardHeader>
            <CardContent>
              {profilesLoading ? (
                <div>Loading business profiles...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Contact Person</TableHead>
                      <TableHead>Onboarding Status</TableHead>
                      <TableHead>Cash Control</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {businessProfiles.map((profile: BusinessProfile) => {
                      const status = getOnboardingStatus(profile);
                      return (
                        <TableRow key={profile.id}>
                          <TableCell className="font-medium">{profile.businessName}</TableCell>
                          <TableCell>{profile.businessType}</TableCell>
                          <TableCell>{profile.contactPerson}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <status.icon className={`h-4 w-4 ${status.color}`} />
                              {status.label}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{profile.cashControlLevel}</Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(profile.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="onboarding" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Onboarding Progress Tracker</CardTitle>
              <CardDescription>Monitor user onboarding progress and follow-up schedules</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {businessProfiles.map((profile: BusinessProfile) => {
                  const status = getOnboardingStatus(profile);
                  return (
                    <Card key={profile.id} className="relative">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold">{profile.businessName}</h3>
                          <div className="flex items-center gap-1">
                            <status.icon className={`h-4 w-4 ${status.color}`} />
                            <span className={`text-sm font-medium ${status.color}`}>
                              {status.label}
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div>Contact: {profile.contactPerson}</div>
                          <div>Business Type: {profile.businessType}</div>
                          <div>Cash Control: {profile.cashControlLevel}</div>
                          {profile.nextFollowUpDate && (
                            <div className="text-blue-600 font-medium">
                              Next Follow-up: {new Date(profile.nextFollowUpDate).toLocaleDateString()}
                            </div>
                          )}
                          {profile.onboardingNotes && (
                            <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                              {profile.onboardingNotes}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UserEditForm({ 
  user, 
  onUpdate, 
  isLoading 
}: { 
  user: User; 
  onUpdate: (data: Partial<User>) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    role: user.role,
    isActive: user.isActive
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="role">Role</Label>
        <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="business_user">Business User</SelectItem>
            <SelectItem value="viewer">Viewer</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="isActive">Account Status</Label>
        <Select 
          value={formData.isActive ? "active" : "inactive"} 
          onValueChange={(value) => setFormData({ ...formData, isActive: value === "active" })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={isLoading} className="w-full">
        {isLoading ? "Updating..." : "Update User"}
      </Button>
    </form>
  );
}