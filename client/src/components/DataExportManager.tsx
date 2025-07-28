import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Download, FileText, Database, Calendar, Shield } from "lucide-react";

interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx';
  dateRange: 'all' | 'last30' | 'last90' | 'last365' | 'custom';
  customStartDate?: string;
  customEndDate?: string;
  includeData: {
    cashEntries: boolean;
    creditEntries: boolean;
    inventory: boolean;
    transactions: boolean;
    businessDrivers: boolean;
    userProfiles: boolean;
  };
}

export default function DataExportManager() {
  const { toast } = useToast();
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'csv',
    dateRange: 'all',
    includeData: {
      cashEntries: true,
      creditEntries: true,
      inventory: true,
      transactions: true,
      businessDrivers: false,
      userProfiles: false
    }
  });
  const [exportProgress, setExportProgress] = useState(0);

  // Export data mutation
  const exportMutation = useMutation({
    mutationFn: async (options: ExportOptions) => {
      setExportProgress(0);
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setExportProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      try {
        const res = await apiRequest("POST", "/api/export/data", options);
        if (!res.ok) throw new Error("Export failed");
        
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        
        const timestamp = new Date().toISOString().split('T')[0];
        const extension = options.format === 'xlsx' ? 'xlsx' : options.format;
        a.download = `donna-export-${timestamp}.${extension}`;
        
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        clearInterval(progressInterval);
        setExportProgress(100);
        
        setTimeout(() => setExportProgress(0), 2000);
        
        return { success: true };
      } catch (error) {
        clearInterval(progressInterval);
        setExportProgress(0);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Export Complete",
        description: "Your data has been exported successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Unable to export data. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Get data statistics for display
  const { data: dataStats } = useQuery({
    queryKey: ["/api/export/stats"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/export/stats");
      return await res.json();
    },
  });

  const handleExport = () => {
    exportMutation.mutate(exportOptions);
  };

  const updateIncludeData = (key: keyof typeof exportOptions.includeData, value: boolean) => {
    setExportOptions(prev => ({
      ...prev,
      includeData: {
        ...prev.includeData,
        [key]: value
      }
    }));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Download className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Data Export & Backup</h1>
        </div>
        <p className="text-gray-600">
          Export your business data for backup, analysis, or migration purposes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Export Configuration */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Export Configuration</CardTitle>
              <CardDescription>
                Choose what data to export and in which format
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Format Selection */}
              <div>
                <Label className="text-base font-medium">Export Format</Label>
                <Select 
                  value={exportOptions.format} 
                  onValueChange={(value: 'csv' | 'json' | 'xlsx') => 
                    setExportOptions(prev => ({ ...prev, format: value }))
                  }
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">CSV - Spreadsheet Compatible</SelectItem>
                    <SelectItem value="xlsx">Excel - Advanced Formatting</SelectItem>
                    <SelectItem value="json">JSON - Developer Friendly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range Selection */}
              <div>
                <Label className="text-base font-medium">Date Range</Label>
                <Select 
                  value={exportOptions.dateRange} 
                  onValueChange={(value: any) => 
                    setExportOptions(prev => ({ ...prev, dateRange: value }))
                  }
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="last30">Last 30 Days</SelectItem>
                    <SelectItem value="last90">Last 90 Days</SelectItem>
                    <SelectItem value="last365">Last Year</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Data Selection */}
              <div>
                <Label className="text-base font-medium mb-3 block">Data to Include</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="cashEntries"
                      checked={exportOptions.includeData.cashEntries}
                      onCheckedChange={(checked) => updateIncludeData('cashEntries', !!checked)}
                    />
                    <Label htmlFor="cashEntries" className="text-sm">
                      Cash Entries ({dataStats?.cashEntries || 0})
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="creditEntries"
                      checked={exportOptions.includeData.creditEntries}
                      onCheckedChange={(checked) => updateIncludeData('creditEntries', !!checked)}
                    />
                    <Label htmlFor="creditEntries" className="text-sm">
                      Credit Entries ({dataStats?.creditEntries || 0})
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="inventory"
                      checked={exportOptions.includeData.inventory}
                      onCheckedChange={(checked) => updateIncludeData('inventory', !!checked)}
                    />
                    <Label htmlFor="inventory" className="text-sm">
                      Inventory Items ({dataStats?.inventory || 0})
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="transactions"
                      checked={exportOptions.includeData.transactions}
                      onCheckedChange={(checked) => updateIncludeData('transactions', !!checked)}
                    />
                    <Label htmlFor="transactions" className="text-sm">
                      Transactions ({dataStats?.transactions || 0})
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="businessDrivers"
                      checked={exportOptions.includeData.businessDrivers}
                      onCheckedChange={(checked) => updateIncludeData('businessDrivers', !!checked)}
                    />
                    <Label htmlFor="businessDrivers" className="text-sm">
                      Business Metrics ({dataStats?.businessDrivers || 0})
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="userProfiles"
                      checked={exportOptions.includeData.userProfiles}
                      onCheckedChange={(checked) => updateIncludeData('userProfiles', !!checked)}
                    />
                    <Label htmlFor="userProfiles" className="text-sm">
                      User Profiles (Admin Only)
                    </Label>
                  </div>
                </div>
              </div>

              {/* Export Progress */}
              {exportProgress > 0 && (
                <div>
                  <Label className="text-base font-medium mb-2 block">Export Progress</Label>
                  <Progress value={exportProgress} className="w-full" />
                  <p className="text-sm text-gray-600 mt-2">
                    {exportProgress === 100 ? 'Export complete!' : `Exporting data... ${exportProgress}%`}
                  </p>
                </div>
              )}

              {/* Export Button */}
              <Button 
                onClick={handleExport}
                disabled={exportMutation.isPending || exportProgress > 0}
                className="w-full"
                size="lg"
              >
                <Download className="mr-2 h-4 w-4" />
                {exportMutation.isPending ? 'Exporting...' : 'Export Data'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Export Info */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Data Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-2">
                <Database className="h-4 w-4 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium">Secure Export</p>
                  <p className="text-gray-600">All exports are encrypted and logged for security.</p>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <FileText className="h-4 w-4 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Data Integrity</p>
                  <p className="text-gray-600">Exports include checksums to verify completeness.</p>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <Calendar className="h-4 w-4 text-purple-600 mt-0.5" />
                <div>
                  <p className="font-medium">Backup Schedule</p>
                  <p className="text-gray-600">Set up automated daily backups in Settings.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  setExportOptions({
                    format: 'csv',
                    dateRange: 'last30',
                    includeData: {
                      cashEntries: true,
                      creditEntries: true,
                      inventory: false,
                      transactions: false,
                      businessDrivers: false,
                      userProfiles: false
                    }
                  });
                }}
              >
                <FileText className="mr-2 h-4 w-4" />
                Financial Data Only
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  setExportOptions({
                    format: 'xlsx',
                    dateRange: 'all',
                    includeData: {
                      cashEntries: true,
                      creditEntries: true,
                      inventory: true,
                      transactions: true,
                      businessDrivers: true,
                      userProfiles: false
                    }
                  });
                }}
              >
                <Database className="mr-2 h-4 w-4" />
                Complete Backup
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}