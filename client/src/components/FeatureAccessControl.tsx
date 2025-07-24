import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AVAILABLE_FEATURES, FEATURE_DISPLAY_NAMES, FeatureName, User } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FeatureAccessControlProps {
  user: User;
  onClose?: () => void;
}

export default function FeatureAccessControl({ user, onClose }: FeatureAccessControlProps) {
  const { toast } = useToast();
  const [featureAccess, setFeatureAccess] = useState<FeatureName[]>(
    user.featureAccess || []
  );

  const updateFeatureAccessMutation = useMutation({
    mutationFn: async (features: FeatureName[]) => {
      const res = await apiRequest("PUT", `/api/admin/users/${user.id}`, {
        featureAccess: features
      });
      if (!res.ok) {
        throw new Error("Failed to update feature access");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "Feature access updated successfully"
      });
      onClose?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error", 
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const toggleFeature = (feature: FeatureName) => {
    setFeatureAccess(prev => 
      prev.includes(feature)
        ? prev.filter(f => f !== feature)
        : [...prev, feature]
    );
  };

  const handleSave = () => {
    updateFeatureAccessMutation.mutate(featureAccess);
  };

  const getDefaultFeatures = (role: string): FeatureName[] => {
    switch (role) {
      case "admin":
        return [...AVAILABLE_FEATURES];
      case "business_user":
        return ["daily_entries", "stock_tracker", "cash_pulse", "profit_lens", "business_drivers", "agent_dashboard"];
      case "viewer":
        return ["cash_pulse", "profit_lens", "business_drivers"];
      default:
        return [];
    }
  };

  const setRoleDefaults = () => {
    setFeatureAccess(getDefaultFeatures(user.role));
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Feature Access Control</CardTitle>
        <CardDescription>
          Configure which features {user.username} can access. Role: <Badge>{user.role}</Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-between items-center">
          <Label className="text-sm font-medium">Current Access ({featureAccess.length} features)</Label>
          <Button variant="outline" size="sm" onClick={setRoleDefaults}>
            Set Role Defaults
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {AVAILABLE_FEATURES.map((feature) => {
            const isEnabled = featureAccess.includes(feature);
            const isAdminOnly = feature === "admin_panel" || feature === "ai_testing";
            const canToggle = user.role === "admin" || !isAdminOnly;

            return (
              <div
                key={feature}
                className={`flex items-center justify-between space-x-2 p-3 rounded-lg border ${
                  isEnabled ? "bg-accent/50" : "bg-background"
                } ${!canToggle ? "opacity-50" : ""}`}
              >
                <div className="flex-1">
                  <Label className="text-sm font-medium">
                    {FEATURE_DISPLAY_NAMES[feature]}
                  </Label>
                  {isAdminOnly && (
                    <Badge variant="secondary" className="ml-2 text-xs">
                      Admin Only
                    </Badge>
                  )}
                </div>
                <Switch
                  checked={isEnabled}
                  onCheckedChange={() => toggleFeature(feature)}
                  disabled={!canToggle}
                />
              </div>
            );
          })}
        </div>

        <div className="flex justify-end space-x-2 pt-4 border-t">
          {onClose && (
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button 
            onClick={handleSave}
            disabled={updateFeatureAccessMutation.isPending}
          >
            {updateFeatureAccessMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}