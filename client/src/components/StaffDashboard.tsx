import { usePermissions, useBusinessPermissions } from "@/hooks/use-permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { User, Clock, Package, DollarSign, Info } from "lucide-react";

export default function StaffDashboard() {
  const permissions = usePermissions();
  const businessPerms = useBusinessPermissions();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Staff Dashboard</h1>
          <p className="text-gray-600">Welcome, {permissions.user?.username}</p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <User className="h-3 w-3 mr-1" />
          Staff Member
        </Badge>
      </div>

      {/* Staff permissions overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Your Access Level
          </CardTitle>
          <CardDescription>
            What you can do with your current permissions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium text-green-600 mb-2">✓ You can do</h3>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Add daily transactions</li>
                <li>• Update inventory items</li>
                <li>• View current cash flow status</li>
                <li>• Get basic AI assistance</li>
                <li>• View your own data entries</li>
              </ul>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium text-amber-600 mb-2">⚠ Limited access</h3>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Cannot view full financial reports</li>
                <li>• Cannot export business data</li>
                <li>• Cannot manage other users</li>
                <li>• Cannot change system settings</li>
                <li>• Cannot access profit analysis</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions for Staff */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-4 text-center">
            <DollarSign className="h-8 w-8 mx-auto mb-2 text-green-600" />
            <h3 className="font-medium">Add Transaction</h3>
            <p className="text-sm text-gray-600">Record daily business activities</p>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-4 text-center">
            <Package className="h-8 w-8 mx-auto mb-2 text-blue-600" />
            <h3 className="font-medium">Update Inventory</h3>
            <p className="text-sm text-gray-600">Manage stock levels</p>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-4 text-center">
            <Clock className="h-8 w-8 mx-auto mb-2 text-purple-600" />
            <h3 className="font-medium">View Status</h3>
            <p className="text-sm text-gray-600">Check current business status</p>
          </CardContent>
        </Card>
      </div>

      {/* Request More Access */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Need More Access?</AlertTitle>
        <AlertDescription>
          Contact your business owner ({businessPerms.companyName || "company admin"}) to request additional permissions or upgrade your role.
        </AlertDescription>
      </Alert>
    </div>
  );
}