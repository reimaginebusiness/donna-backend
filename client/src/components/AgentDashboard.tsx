import { useState, useMemo, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, CheckCircle, AlertTriangle, Clock, TrendingUp, DollarSign, Users, Zap, Star, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";

const AI_AGENTS = [
  {
    id: "cash-flow-guardian",
    name: "Cash Flow Guardian",
    emoji: "💰",
    description: "Monitors cash flow and liquidity",
    color: "from-green-500 to-emerald-600",
    bgColor: "bg-green-50",
    textColor: "text-green-700"
  },
  {
    id: "profit-maximizer", 
    name: "Profit Maximizer",
    emoji: "📈",
    description: "Optimizes profitability and margins",
    color: "from-blue-500 to-cyan-600",
    bgColor: "bg-blue-50",
    textColor: "text-blue-700"
  },
  {
    id: "sales-coach",
    name: "Sales Coach", 
    emoji: "🚀",
    description: "Drives sales performance and growth",
    color: "from-purple-500 to-pink-600",
    bgColor: "bg-purple-50",
    textColor: "text-purple-700"
  },
  {
    id: "efficiency-orchestrator",
    name: "Efficiency Orchestrator",
    emoji: "⚡",
    description: "Streamlines operations and processes",
    color: "from-orange-500 to-red-600", 
    bgColor: "bg-orange-50",
    textColor: "text-orange-700"
  },
  {
    id: "growth-catalyst",
    name: "Growth Catalyst",
    emoji: "🌟",
    description: "Identifies expansion opportunities",
    color: "from-indigo-500 to-purple-600",
    bgColor: "bg-indigo-50", 
    textColor: "text-indigo-700"
  }
];

const AGENT_INSIGHTS = {
  "cash-flow-guardian": [
    {
      id: 1,
      agentId: "cash-flow-guardian",
      message: "💸 You've got ₹5,600 on hand — nice! Your cash flow is steady this week.",
      priority: "Medium",
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    },
    {
      id: 2,
      agentId: "cash-flow-guardian",
      message: "🔄 ₹2,400 in receivables due this week. Consider gentle follow-ups to keep cash flowing.",
      priority: "High",
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    }
  ],
  "profit-maximizer": [
    {
      id: 3,
      agentId: "profit-maximizer",
      message: "🎉 Great news! Your profit margin hit 35% this week — that's ₹1,200 more than last week!",
      priority: "Low",
      actionable: false,
      completed: false,
      timestamp: new Date().toISOString()
    },
    {
      id: 4,
      agentId: "profit-maximizer",
      message: "📊 Your top-performing products are generating solid margins. Consider promoting these high-margin items more.",
      priority: "Medium", 
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    }
  ],
  "sales-coach": [
    {
      id: 5,
      agentId: "sales-coach",
      message: "🚀 Sales momentum is building! You've processed 15 orders this week with an average value of ₹340.",
      priority: "Low",
      actionable: false,
      completed: false,
      timestamp: new Date().toISOString()
    },
    {
      id: 6,
      agentId: "sales-coach",
      message: "📈 Your conversion rate is up 12% from last week. Time to capitalize on this momentum!",
      priority: "Medium",
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    }
  ],
  "efficiency-orchestrator": [
    {
      id: 7,
      agentId: "efficiency-orchestrator",
      message: "⚡ You processed 15 orders efficiently today with minimal delays. Great operational rhythm!",
      priority: "Low",
      actionable: false,
      completed: false,
      timestamp: new Date().toISOString()
    },
    {
      id: 8,
      agentId: "efficiency-orchestrator",
      message: "🔧 I've identified 3 inventory items that need reordering to prevent stockouts.",
      priority: "High",
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    }
  ],
  "growth-catalyst": [
    {
      id: 9,
      agentId: "growth-catalyst",
      message: "🌟 Time to expand! Your consistent profits show growth potential in new product categories.",
      priority: "Medium",
      actionable: true,
      completed: false,
      timestamp: new Date().toISOString()
    },
    {
      id: 10,
      agentId: "growth-catalyst",
      message: "💡 Based on your cash flow patterns, you could support a 20% inventory expansion.",
      priority: "Low",
      actionable: false,
      completed: false,
      timestamp: new Date().toISOString()
    }
  ]
};

const priorityConfig = {
  "High": { variant: "destructive" as const, color: "text-red-600" },
  "Medium": { variant: "default" as const, color: "text-blue-600" },
  "Low": { variant: "secondary" as const, color: "text-green-600" },
  "Info": { variant: "outline" as const, color: "text-slate-600" }
};

interface AIInsight {
  agent: string;
  priority: "High Priority" | "Medium Priority" | "Low Priority" | "Info";
  message: string;
  actionsTaken: number;
  savingsGenerated: number;
  recommendations: string[];
}

interface AgentDashboardProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function AgentDashboard({ onDateRangeChange }: AgentDashboardProps) {
  const [selectedAgent, setSelectedAgent] = useState("all");
  const [insights, setInsights] = useState(AGENT_INSIGHTS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null);

  // Initialize with current month for date filtering
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start, end };
  });

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);

  // Fetch AI insights from the server with date range
  const { data: aiInsights, isLoading: aiLoading, refetch } = useQuery<AIInsight[]>({
    queryKey: ["/api/ai/business-insights", dateRange.start.toISOString(), dateRange.end.toISOString()],
    queryFn: async () => {
      const response = await fetch(`/api/ai/business-insights?startDate=${dateRange.start.toISOString()}&endDate=${dateRange.end.toISOString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch business insights');
      }
      return response.json();
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  // Convert AI insights to the format expected by the dashboard
  const convertAIInsights = (insights: AIInsight[]) => {
    const agentMapping = {
      "Cash Flow Guardian": "cash-flow-guardian",
      "Profit Maximizer": "profit-maximizer", 
      "Sales Coach": "sales-coach",
      "Efficiency Orchestrator": "efficiency-orchestrator",
      "Growth Catalyst": "growth-catalyst"
    };

    const convertedInsights = {};
    
    insights.forEach((insight, index) => {
      const agentId = agentMapping[insight.agent] || "cash-flow-guardian";
      if (!convertedInsights[agentId]) {
        convertedInsights[agentId] = [];
      }
      
      convertedInsights[agentId].push({
        id: 1000 + index, // Use high IDs to avoid conflicts
        agentId,
        message: insight.message,
        priority: insight.priority === "Info" ? "Info" : insight.priority.replace(" Priority", ""),
        actionable: insight.recommendations.length > 0,
        completed: false,
        timestamp: new Date().toISOString(),
        aiGenerated: true
      });
    });

    return convertedInsights;
  };

  // Use AI insights when available, fallback to mock data when not
  const mergedInsights = useMemo(() => {
    if (aiInsights && aiInsights.length > 0) {
      const convertedAI = convertAIInsights(aiInsights);
      return convertedAI;
    }
    return insights;
  }, [aiInsights, insights]);

  // Filter insights based on selected agent
  const filteredInsights = useMemo(() => {
    if (selectedAgent === "all") {
      return Object.values(mergedInsights).flat().sort((a, b) => {
        const priorityOrder = { "High": 4, "Medium": 3, "Low": 2, "Info": 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });
    }
    return mergedInsights[selectedAgent] || [];
  }, [selectedAgent, mergedInsights]);

  // Calculate metrics
  const allInsights = Object.values(mergedInsights).flat();
  const activeInsights = allInsights.length;
  const completedActions = allInsights.filter(insight => insight.completed).length;
  const highPriorityCount = allInsights.filter(insight => insight.priority === "High").length;

  // Mark insight as completed
  const markInsightCompleted = (insightId: number) => {
    setInsights(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(agentId => {
        updated[agentId] = updated[agentId].map(insight => 
          insight.id === insightId ? { ...insight, completed: true } : insight
        );
      });
      return updated;
    });
  };

  const handleRefresh = async () => {
    console.log("Refreshing AI insights...");
    try {
      // Invalidate the cache to force a fresh fetch
      await queryClient.invalidateQueries({ queryKey: ["/api/ai/business-insights"] });
      // Also trigger a manual refetch
      const result = await refetch();
      console.log("Refresh completed:", result);
    } catch (error) {
      console.error("Refresh failed:", error);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Agent Dashboard</h2>
            <p className="text-slate-600 text-lg">Your AI-powered business intelligence team</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="bg-white border rounded-lg p-4 lg:min-w-[300px]">
              <h3 className="text-sm font-medium text-slate-900 mb-3">Select Period</h3>
              <DateRangeSelector
                value={dateRange}
                onChange={setDateRange}
              />
            </div>
            <div className="flex items-center gap-2">
              {aiLoading && <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />}
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh AI Insights
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Agent Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Insights</p>
                <p className="text-2xl font-bold text-slate-900">{activeInsights}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Brain className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Completed Actions</p>
                <p className="text-2xl font-bold text-green-600">{completedActions}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">High Priority</p>
                <p className="text-2xl font-bold text-red-600">{highPriorityCount}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Filter Navigation */}
      <div className="mb-8">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedAgent("all")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedAgent === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All Agents
          </button>
          {AI_AGENTS.map((agent) => (
            <button
              key={agent.id}
              onClick={() => setSelectedAgent(agent.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedAgent === agent.id
                  ? `bg-gradient-to-r ${agent.color} text-white`
                  : `${agent.bgColor} ${agent.textColor} hover:opacity-80`
              }`}
            >
              {agent.emoji} {agent.name}
            </button>
          ))}
        </div>
      </div>

      {/* Insight Display Cards */}
      <div className="space-y-4">
        {filteredInsights.map((insight) => {
          const agent = AI_AGENTS.find(a => a.id === insight.agentId);
          if (!agent) return null;
          
          return (
            <Card key={insight.id} className="mb-4">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-lg ${agent.bgColor} flex items-center justify-center`}>
                      <span className="text-lg">{agent.emoji}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900">{agent.name}</h4>
                      <p className="text-sm text-slate-500">
                        {new Date(insight.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={priorityConfig[insight.priority]?.variant || "default"}
                    className="text-xs"
                  >
                    {insight.priority}
                  </Badge>
                </div>
                
                <div className="text-slate-700 mb-4 leading-relaxed">
                  {insight.message}
                  {insight.aiGenerated && (
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                        AI Generated
                      </Badge>
                    </div>
                  )}
                </div>
                
                {insight.actionable && (
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      onClick={() => markInsightCompleted(insight.id)}
                      disabled={insight.completed}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      {insight.completed ? "Done" : "Mark Done"}
                    </Button>
                    <Button size="sm" variant="outline">
                      <Clock className="h-4 w-4 mr-2" />
                      Later
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredInsights.length === 0 && (
        <div className="text-center py-12">
          <div className="text-slate-400 mb-4">
            <Brain className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No insights available</h3>
          <p className="text-slate-600">
            {selectedAgent === "all" 
              ? "Your AI agents are processing business data to generate insights."
              : `${AI_AGENTS.find(a => a.id === selectedAgent)?.name} is analyzing your business data.`
            }
          </p>
        </div>
      )}
    </div>
  );
}