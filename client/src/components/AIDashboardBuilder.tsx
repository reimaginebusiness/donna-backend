import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Target, 
  BarChart3, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Package,
  Plus,
  Settings,
  Eye,
  Trash2,
  RefreshCw,
  Brain,
  Zap,
  Award
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";

interface DashboardWidget {
  id: string;
  type: "metric" | "chart" | "insight";
  title: string;
  category: "financial" | "operational" | "customer" | "growth";
  data?: any;
  aiGenerated?: boolean;
}

interface CustomDashboard {
  id: string;
  name: string;
  description: string;
  widgets: DashboardWidget[];
  createdAt: Date;
  lastUpdated: Date;
}

export function AIDashboardBuilder() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [dashboards, setDashboards] = useState<CustomDashboard[]>([]);
  const [activeDashboard, setActiveDashboard] = useState<string>("");
  const [isBuilding, setIsBuilding] = useState(false);
  const [newDashboardName, setNewDashboardName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("financial");

  const dashboardTemplates = [
    {
      id: "executive_summary",
      name: "Executive Summary",
      description: "High-level overview with key business metrics and performance indicators",
      category: "financial",
      icon: Award,
      color: "text-blue-600"
    },
    {
      id: "financial_health",
      name: "Financial Health Monitor",
      description: "Deep dive into cash flow, profitability, and financial trends",
      category: "financial",
      icon: DollarSign,
      color: "text-green-600"
    },
    {
      id: "operations_dashboard",
      name: "Operations Command Center",
      description: "Track inventory, efficiency metrics, and operational performance",
      category: "operational",
      icon: Package,
      color: "text-orange-600"
    },
    {
      id: "customer_insights",
      name: "Customer Intelligence",
      description: "Customer behavior, acquisition metrics, and retention analytics",
      category: "customer",
      icon: Users,
      color: "text-purple-600"
    },
    {
      id: "growth_tracker",
      name: "Growth Accelerator",
      description: "Track growth metrics, opportunities, and strategic initiatives",
      category: "growth",
      icon: TrendingUp,
      color: "text-red-600"
    }
  ];

  const availableWidgets = [
    { id: "revenue_trend", name: "Revenue Trend", type: "chart", category: "financial" },
    { id: "profit_margin", name: "Profit Margin", type: "metric", category: "financial" },
    { id: "cash_flow", name: "Cash Flow Analysis", type: "chart", category: "financial" },
    { id: "customer_count", name: "Customer Count", type: "metric", category: "customer" },
    { id: "inventory_levels", name: "Inventory Levels", type: "chart", category: "operational" },
    { id: "growth_rate", name: "Growth Rate", type: "metric", category: "growth" },
    { id: "ai_insights", name: "AI Business Insights", type: "insight", category: "growth" }
  ];

  const buildAIDashboard = async (templateId: string) => {
    setIsBuilding(true);
    
    try {
      const response = await fetch("/api/ai/build-dashboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          templateId,
          businessContext: {
            companyName: user?.companyName,
            username: user?.username,
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to build AI dashboard");
      }

      const data = await response.json();
      const newDashboard: CustomDashboard = {
        id: `dashboard_${Date.now()}`,
        name: data.name,
        description: data.description,
        widgets: data.widgets,
        createdAt: new Date(),
        lastUpdated: new Date()
      };

      setDashboards(prev => [...prev, newDashboard]);
      setActiveDashboard(newDashboard.id);
      
      toast({
        title: "Dashboard created",
        description: `AI-powered ${data.name} dashboard is ready!`,
      });
    } catch (error) {
      console.error("Dashboard Build Error:", error);
      toast({
        title: "Build failed",
        description: "Unable to create AI dashboard. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsBuilding(false);
    }
  };

  const createCustomDashboard = () => {
    if (!newDashboardName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a dashboard name",
        variant: "destructive",
      });
      return;
    }

    const newDashboard: CustomDashboard = {
      id: `custom_${Date.now()}`,
      name: newDashboardName,
      description: "Custom dashboard",
      widgets: [],
      createdAt: new Date(),
      lastUpdated: new Date()
    };

    setDashboards(prev => [...prev, newDashboard]);
    setActiveDashboard(newDashboard.id);
    setNewDashboardName("");
    
    toast({
      title: "Dashboard created",
      description: "Your custom dashboard is ready for widgets!",
    });
  };

  const addWidget = (widgetType: any) => {
    if (!activeDashboard) return;

    const newWidget: DashboardWidget = {
      id: `widget_${Date.now()}`,
      type: widgetType.type,
      title: widgetType.name,
      category: widgetType.category as any,
    };

    setDashboards(prev => prev.map(dashboard => {
      if (dashboard.id === activeDashboard) {
        return {
          ...dashboard,
          widgets: [...dashboard.widgets, newWidget],
          lastUpdated: new Date()
        };
      }
      return dashboard;
    }));
  };

  const removeWidget = (widgetId: string) => {
    setDashboards(prev => prev.map(dashboard => {
      if (dashboard.id === activeDashboard) {
        return {
          ...dashboard,
          widgets: dashboard.widgets.filter(w => w.id !== widgetId),
          lastUpdated: new Date()
        };
      }
      return dashboard;
    }));
  };

  const activeDashboardData = dashboards.find(d => d.id === activeDashboard);

  const renderWidget = (widget: DashboardWidget) => {
    switch (widget.type) {
      case "metric":
        return (
          <Card key={widget.id} className="relative group">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center justify-between">
                {widget.title}
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeWidget(widget.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">₹45,230</div>
              <div className="text-sm text-muted-foreground">+12% vs last month</div>
            </CardContent>
          </Card>
        );
      
      case "chart":
        const chartData = [
          { name: 'Jan', value: 4000 },
          { name: 'Feb', value: 3000 },
          { name: 'Mar', value: 5000 },
          { name: 'Apr', value: 4500 },
          { name: 'May', value: 6000 },
        ];
        
        return (
          <Card key={widget.id} className="relative group">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center justify-between">
                {widget.title}
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeWidget(widget.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        );
      
      case "insight":
        return (
          <Card key={widget.id} className="relative group">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  {widget.title}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeWidget(widget.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                  <Zap className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium">Opportunity Detected</p>
                    <p className="text-muted-foreground">Your profit margins increased 8% this month. Consider expanding your top-performing product lines.</p>
                  </div>
                </div>
                {widget.aiGenerated && (
                  <Badge variant="secondary" className="text-xs">
                    <Brain className="h-3 w-3 mr-1" />
                    AI Generated
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Target className="h-8 w-8 text-blue-600" />
          <div>
            <h2 className="text-3xl font-bold text-slate-900">AI Dashboard Builder</h2>
            <p className="text-slate-600 text-lg">Create custom business intelligence dashboards powered by AI</p>
          </div>
        </div>
        
        <Alert>
          <Target className="h-4 w-4" />
          <AlertDescription>
            Build personalized dashboards with AI-powered insights, custom widgets, and real-time business intelligence.
          </AlertDescription>
        </Alert>
      </div>

      <Tabs defaultValue="templates" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="templates">AI Templates</TabsTrigger>
          <TabsTrigger value="custom">Custom Builder</TabsTrigger>
          <TabsTrigger value="my-dashboards">My Dashboards</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dashboardTemplates.map((template) => {
              const Icon = template.icon;
              return (
                <Card key={template.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <Icon className={`h-6 w-6 ${template.color}`} />
                      <div>
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <Badge variant="outline" className="mt-1">
                          {template.category}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="text-sm mt-2">
                      {template.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      className="w-full"
                      onClick={() => buildAIDashboard(template.id)}
                      disabled={isBuilding}
                    >
                      {isBuilding ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Building...
                        </>
                      ) : (
                        <>
                          <Brain className="h-4 w-4 mr-2" />
                          Build with AI
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create Custom Dashboard</CardTitle>
              <CardDescription>
                Build your own dashboard by adding specific widgets and metrics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Input
                  placeholder="Dashboard name"
                  value={newDashboardName}
                  onChange={(e) => setNewDashboardName(e.target.value)}
                />
                <Button onClick={createCustomDashboard}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </div>
            </CardContent>
          </Card>

          {activeDashboard && (
            <Card>
              <CardHeader>
                <CardTitle>Available Widgets</CardTitle>
                <CardDescription>
                  Click on any widget to add it to your dashboard
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {availableWidgets.map((widget) => (
                    <Button
                      key={widget.id}
                      variant="outline"
                      className="h-auto p-4 flex flex-col items-center gap-2"
                      onClick={() => addWidget(widget)}
                    >
                      <BarChart3 className="h-6 w-6" />
                      <span className="text-sm text-center">{widget.name}</span>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="my-dashboards" className="space-y-6">
          {dashboards.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">No dashboards yet</p>
                <p className="text-sm text-muted-foreground">Create your first dashboard using AI templates or custom builder</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex gap-4 mb-6">
                <Select value={activeDashboard} onValueChange={setActiveDashboard}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Select dashboard" />
                  </SelectTrigger>
                  <SelectContent>
                    {dashboards.map((dashboard) => (
                      <SelectItem key={dashboard.id} value={dashboard.id}>
                        {dashboard.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {activeDashboardData && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold">{activeDashboardData.name}</h3>
                      <p className="text-muted-foreground">{activeDashboardData.description}</p>
                    </div>
                    <Badge variant="secondary">
                      {activeDashboardData.widgets.length} widgets
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activeDashboardData.widgets.map(renderWidget)}
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}