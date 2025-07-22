import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, LineChart, PieChart, TrendingUp, TrendingDown, Minus, Target, Lightbulb, Gauge, RefreshCw, Sparkles, BarChart3, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import { formatCurrency } from "@/lib/utils";

interface GeneratedKPI {
  id: string;
  name: string;
  description: string;
  formula: string;
  currentValue: number;
  previousValue: number;
  target: number;
  trend: "up" | "down" | "stable";
  category: "financial" | "operational" | "customer" | "growth";
  priority: "high" | "medium" | "low";
  interpretation: string;
  recommendations: string[];
  dataSource: string[];
  createdAt: Date;
}

interface GeneratedDashboard {
  id: string;
  title: string;
  description: string;
  kpis: GeneratedKPI[];
  layout: "grid" | "column" | "mixed";
  visualizations: {
    type: "chart" | "metric" | "gauge" | "table";
    kpiIds: string[];
    configuration: any;
  }[];
  insights: string[];
  createdAt: Date;
}

const CATEGORY_COLORS = {
  financial: { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  operational: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  customer: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  growth: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" }
};

const PRIORITY_COLORS = {
  high: "bg-red-100 text-red-800",
  medium: "bg-yellow-100 text-yellow-800", 
  low: "bg-green-100 text-green-800"
};

const DASHBOARD_FOCUS_OPTIONS = [
  { value: "financial", label: "Financial Performance" },
  { value: "operational", label: "Operations Excellence" },
  { value: "customer", label: "Customer Analytics" },
  { value: "growth", label: "Growth & Expansion" },
  { value: "general", label: "General Business" }
];

export function GenerativeDashboards() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date()
  });
  const [activeTab, setActiveTab] = useState<string>("kpis");
  const [dashboardFocus, setDashboardFocus] = useState<string>("general");

  // Fetch intelligent KPIs
  const { data: kpis = [], isLoading: kpisLoading, refetch: refetchKPIs } = useQuery<GeneratedKPI[]>({
    queryKey: ["/api/ai/intelligent-kpis", dateRange],
    queryFn: async () => {
      const params = new URLSearchParams({
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString()
      });
      const response = await fetch(`/api/ai/intelligent-kpis?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch intelligent KPIs");
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000 // Cache for 10 minutes
  });

  // Fetch dynamic dashboard
  const { data: dashboard, isLoading: dashboardLoading, refetch: refetchDashboard } = useQuery<GeneratedDashboard>({
    queryKey: ["/api/ai/dynamic-dashboard", dateRange, dashboardFocus],
    queryFn: async () => {
      const params = new URLSearchParams({
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString(),
        focus: dashboardFocus
      });
      const response = await fetch(`/api/ai/dynamic-dashboard?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch dynamic dashboard");
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000,
    enabled: activeTab === "dashboard"
  });

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up": return <TrendingUp className="h-4 w-4 text-green-600" />;
      case "down": return <TrendingDown className="h-4 w-4 text-red-600" />;
      default: return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  const getValueWithTrend = (current: number, previous: number, category: string) => {
    const change = current - previous;
    const changePercent = previous !== 0 ? (change / previous) * 100 : 0;
    
    if (category === "financial" && Math.abs(current) > 1000) {
      return {
        display: formatCurrency(current),
        change: changePercent.toFixed(1) + "%",
        changeValue: formatCurrency(change)
      };
    } else {
      return {
        display: current.toFixed(1),
        change: changePercent.toFixed(1) + "%", 
        changeValue: change.toFixed(1)
      };
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            AI Dashboards & KPIs
          </h1>
          <p className="text-slate-600 mt-2">
            AI-generated dashboards and intelligent KPIs that adapt to your business needs
          </p>
        </div>
        <div className="flex items-center gap-3">
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
            maxDate={new Date()}
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="kpis" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Intelligent KPIs
          </TabsTrigger>
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Dynamic Dashboard
          </TabsTrigger>
        </TabsList>

        {/* KPIs Tab */}
        <TabsContent value="kpis" className="mt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-900">AI-Generated KPIs</h2>
            <Button 
              onClick={() => refetchKPIs()}
              disabled={kpisLoading}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${kpisLoading ? 'animate-spin' : ''}`} />
              Refresh KPIs
            </Button>
          </div>

          {kpisLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-8 bg-slate-200 rounded w-1/3 mb-4"></div>
                    <div className="space-y-2">
                      <div className="h-3 bg-slate-200 rounded"></div>
                      <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : kpis.length === 0 ? (
            <Card className="border-dashed border-2 border-slate-200">
              <CardContent className="p-12 text-center">
                <Target className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No KPIs Generated</h3>
                <p className="text-slate-600 mb-4">
                  Ensure you have business data for the selected period to generate intelligent KPIs.
                </p>
                <Button onClick={() => refetchKPIs()} disabled={kpisLoading}>
                  <Sparkles className={`h-4 w-4 mr-2 ${kpisLoading ? 'animate-spin' : ''}`} />
                  Generate KPIs
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {kpis.map((kpi) => {
                const categoryStyle = CATEGORY_COLORS[kpi.category];
                const values = getValueWithTrend(kpi.currentValue, kpi.previousValue, kpi.category);
                
                return (
                  <Card key={kpi.id} className={`hover:shadow-lg transition-shadow border-l-4 ${categoryStyle.border}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg leading-tight">{kpi.name}</CardTitle>
                          <CardDescription className="mt-1">{kpi.description}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={PRIORITY_COLORS[kpi.priority]}>
                            {kpi.priority}
                          </Badge>
                          <Badge variant="outline" className={`${categoryStyle.bg} ${categoryStyle.text}`}>
                            {kpi.category}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {/* Current Value */}
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-slate-900">{values.display}</div>
                          <div className="flex items-center gap-2 text-sm">
                            {getTrendIcon(kpi.trend)}
                            <span className={`font-medium ${
                              kpi.trend === 'up' ? 'text-green-600' : 
                              kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                            }`}>
                              {values.change}
                            </span>
                            <span className="text-slate-500">vs last period</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-slate-500">Target</div>
                          <div className="text-lg font-semibold text-slate-700">
                            {kpi.category === "financial" && Math.abs(kpi.target) > 1000 
                              ? formatCurrency(kpi.target) 
                              : kpi.target.toFixed(1)}
                          </div>
                        </div>
                      </div>

                      {/* Progress to Target */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Progress to Target</span>
                          <span className="font-medium">
                            {kpi.target !== 0 ? ((kpi.currentValue / kpi.target) * 100).toFixed(0) : 0}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              (kpi.currentValue / kpi.target) >= 1 ? 'bg-green-500' :
                              (kpi.currentValue / kpi.target) >= 0.7 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(100, (kpi.currentValue / kpi.target) * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Interpretation */}
                      <div className={`p-3 rounded-lg ${categoryStyle.bg}`}>
                        <p className={`text-sm ${categoryStyle.text}`}>
                          {kpi.interpretation}
                        </p>
                      </div>

                      {/* Recommendations */}
                      {kpi.recommendations && kpi.recommendations.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-slate-900 flex items-center gap-2">
                            <Lightbulb className="h-4 w-4" />
                            Recommendations
                          </h4>
                          <ul className="space-y-1">
                            {kpi.recommendations.slice(0, 2).map((rec, index) => (
                              <li key={index} className="text-sm text-slate-600 flex items-start gap-2">
                                <span className="text-slate-400">•</span>
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Formula & Data Source */}
                      <div className="pt-3 border-t border-slate-100">
                        <div className="text-xs text-slate-500 space-y-1">
                          <div><strong>Formula:</strong> {kpi.formula}</div>
                          <div><strong>Data:</strong> {kpi.dataSource.join(", ")}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-900">AI-Generated Dashboard</h2>
            <div className="flex items-center gap-3">
              <Select value={dashboardFocus} onValueChange={setDashboardFocus}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Dashboard focus" />
                </SelectTrigger>
                <SelectContent>
                  {DASHBOARD_FOCUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                onClick={() => refetchDashboard()}
                disabled={dashboardLoading}
                variant="outline"
                size="sm"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${dashboardLoading ? 'animate-spin' : ''}`} />
                Regenerate
              </Button>
            </div>
          </div>

          {dashboardLoading ? (
            <div className="space-y-6">
              <Card className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="h-32 bg-slate-200 rounded"></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : dashboard ? (
            <div className="space-y-6">
              {/* Dashboard Header */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Gauge className="h-5 w-5" />
                    {dashboard.title}
                  </CardTitle>
                  <CardDescription>{dashboard.description}</CardDescription>
                </CardHeader>
                {dashboard.insights && dashboard.insights.length > 0 && (
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {dashboard.insights.map((insight, index) => (
                        <div key={index} className="p-4 bg-blue-50 rounded-lg">
                          <p className="text-sm text-blue-700">{insight}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* KPIs Grid */}
              {dashboard.kpis && dashboard.kpis.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dashboard.kpis.slice(0, 6).map((kpi) => {
                    const categoryStyle = CATEGORY_COLORS[kpi.category];
                    const values = getValueWithTrend(kpi.currentValue, kpi.previousValue, kpi.category);
                    
                    return (
                      <Card key={kpi.id} className={`${categoryStyle.bg} ${categoryStyle.border} border-l-4`}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{kpi.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xl font-bold text-slate-900">{values.display}</div>
                              <div className="flex items-center gap-1 text-sm">
                                {getTrendIcon(kpi.trend)}
                                <span className={`font-medium ${
                                  kpi.trend === 'up' ? 'text-green-600' : 
                                  kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                                }`}>
                                  {values.change}
                                </span>
                              </div>
                            </div>
                            <Badge className={PRIORITY_COLORS[kpi.priority]}>
                              {kpi.priority}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <Card className="border-dashed border-2 border-slate-200">
              <CardContent className="p-12 text-center">
                <BarChart3 className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No Dashboard Available</h3>
                <p className="text-slate-600 mb-4">
                  Select a focus area and ensure you have business data to generate an AI dashboard.
                </p>
                <Button onClick={() => refetchDashboard()} disabled={dashboardLoading}>
                  <Sparkles className={`h-4 w-4 mr-2 ${dashboardLoading ? 'animate-spin' : ''}`} />
                  Generate Dashboard
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}