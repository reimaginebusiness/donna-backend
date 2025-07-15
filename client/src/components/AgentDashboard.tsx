import { Shield, Megaphone, TrendingUp, Settings, Plus, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";

interface BusinessInsight {
  agent: string;
  priority: "High Priority" | "Medium Priority" | "Low Priority" | "Info";
  message: string;
  actionsTaken: number;
  savingsGenerated: number;
  recommendations: string[];
}

export function AgentDashboard() {
  const { data: insights, isLoading, error, refetch } = useQuery<BusinessInsight[]>({
    queryKey: ["/api/ai/business-insights"],
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High Priority": return "bg-red-500";
      case "Medium Priority": return "bg-yellow-500"; 
      case "Low Priority": return "bg-blue-500";
      default: return "bg-gray-500";
    }
  };

  const getAgentIcon = (agent: string) => {
    switch (agent) {
      case "Cash Flow Guardian": return Shield;
      case "Sales Coach": return Megaphone;
      case "Profit Maximizer": return TrendingUp;
      case "Efficiency Orchestrator": return Settings;
      default: return Settings;
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading AI insights...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 mx-auto text-red-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to Load AI Insights</h3>
              <p className="text-muted-foreground mb-4">
                There was an error connecting to the AI service. Please check your OpenAI API key configuration.
              </p>
              <Button onClick={handleRefresh} variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalInsights = insights?.length || 0;
  const totalActions = insights?.reduce((sum, insight) => sum + insight.actionsTaken, 0) || 0;
  const totalSavings = insights?.reduce((sum, insight) => sum + insight.savingsGenerated, 0) || 0;
  const activeAgents = new Set(insights?.map(insight => insight.agent)).size || 0;

  const metrics = [
    { label: "Actions Taken", value: totalActions.toString(), color: "text-slate-900" },
    { label: "Savings Generated", value: `₹${totalSavings.toFixed(0)}`, color: "text-green-600" },
    { label: "Active Agents", value: activeAgents.toString(), color: "text-blue-600" },
    { label: "Total Insights", value: totalInsights.toString(), color: "text-purple-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">AI Business Insights</h2>
          <p className="text-muted-foreground">Your intelligent business advisors working 24/7</p>
        </div>
        <Button onClick={handleRefresh} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <Card key={index}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{metric.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${metric.color}`}>{metric.value}</div>
              <p className="text-xs text-muted-foreground">Real-time data</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {insights?.map((insight, index) => {
          const IconComponent = getAgentIcon(insight.agent);
          return (
            <Card key={index} className="border-l-4" style={{ borderLeftColor: getPriorityColor(insight.priority).replace('bg-', '') }}>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-4 w-4" />
                    <CardTitle className="text-sm">{insight.agent}</CardTitle>
                  </div>
                  <Badge variant="outline" className={`${getPriorityColor(insight.priority)} text-white`}>
                    {insight.priority}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{insight.message}</p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">{insight.actionsTaken}</div>
                    <div className="text-xs text-muted-foreground">Actions Taken</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">₹{insight.savingsGenerated.toFixed(0)}</div>
                    <div className="text-xs text-muted-foreground">Savings Generated</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-medium">AI Recommendations:</div>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {insight.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-blue-500">•</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button variant="outline" size="sm" className="w-full">
                  View Details
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {insights?.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No AI Insights Available</h3>
              <p className="text-muted-foreground">
                Add business data (inventory, transactions, cash entries) to generate AI-powered insights.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
