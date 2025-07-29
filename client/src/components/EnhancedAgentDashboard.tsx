import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle, Lightbulb, TrendingUp, DollarSign, Users, Zap, Star, RefreshCw, Calendar, Filter } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";

const AI_AGENTS = [
  {
    id: "cash-flow-guardian",
    name: "Money Helper",
    emoji: "💰",
    description: "Cash flow & payments",
    color: "from-green-400 to-emerald-500",
    icon: DollarSign
  },
  {
    id: "profit-maximizer", 
    name: "Profit Coach",
    emoji: "📈",
    description: "Margins & profitability",
    color: "from-blue-400 to-cyan-500",
    icon: TrendingUp
  },
  {
    id: "sales-coach",
    name: "Sales Friend", 
    emoji: "🚀",
    description: "Sales & customers",
    color: "from-purple-400 to-pink-500",
    icon: Users
  },
  {
    id: "efficiency-orchestrator",
    name: "Time Saver",
    emoji: "⚡",
    description: "Operations & efficiency",
    color: "from-orange-400 to-red-500",
    icon: Zap
  },
  {
    id: "growth-catalyst",
    name: "Growth Buddy",
    emoji: "🌟",
    description: "Growth & expansion",
    color: "from-indigo-400 to-purple-500",
    icon: Star
  }
];

interface InsightCardProps {
  insight: any;
  type: 'reminder' | 'notification' | 'actionable';
}

function InsightCard({ insight, type }: InsightCardProps) {
  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'reminder':
        return {
          icon: AlertTriangle,
          color: 'text-amber-600',
          bgColor: 'bg-amber-50 border-amber-200',
          title: 'Needs Attention'
        };
      case 'notification':
        return {
          icon: CheckCircle,
          color: 'text-green-600',
          bgColor: 'bg-green-50 border-green-200',
          title: 'Great News'
        };
      case 'actionable':
        return {
          icon: Lightbulb,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50 border-blue-200',
          title: 'Smart Recommendation'
        };
      default:
        return {
          icon: Lightbulb,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50 border-gray-200',
          title: 'Insight'
        };
    }
  };

  const config = getTypeConfig(type);
  const Icon = config.icon;
  const agent = AI_AGENTS.find(a => a.id === insight.agentId);

  return (
    <Card className={`${config.bgColor} border transition-all hover:shadow-md`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-full ${config.bgColor}`}>
            <Icon className={`h-4 w-4 ${config.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">{agent?.emoji}</span>
              <span className="font-medium text-sm text-gray-700">{agent?.name}</span>
              <Badge variant="outline" className="text-xs">
                {insight.priority}
              </Badge>
            </div>
            <p className="text-sm text-gray-900 leading-relaxed">{insight.message}</p>
            {insight.recommendations && insight.recommendations.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs font-medium text-gray-600 mb-1">Quick Actions:</p>
                <ul className="text-xs text-gray-700 space-y-1">
                  {insight.recommendations.slice(0, 2).map((rec: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className="text-gray-400">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function EnhancedAgentDashboard() {
  // Initialize with June-July 2025 to match actual transaction dates
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const start = new Date('2025-06-01');
    const end = new Date('2025-07-31');
    return { start, end };
  });

  const [activeTab, setActiveTab] = useState("overview");
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch AI insights based on current date range
  const { data: insights = [], isLoading, error } = useQuery({
    queryKey: ['/api/ai-agent-insights', dateRange.start.toISOString(), dateRange.end.toISOString()],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch inventory for stock alerts
  const { data: inventoryItems = [] } = useQuery({
    queryKey: ["/api/inventory"],
  });

  // Use real-time categorized insights with enhanced intelligence
  const categorizedInsights = useMemo(() => {
    const insightsArray = Array.isArray(insights) ? insights : [];
    const inventoryArray = Array.isArray(inventoryItems) ? inventoryItems : [];
    
    // Use the category field from real-time AI insights for intelligent categorization
    const reminders = insightsArray.filter((insight: any) => 
      insight.category === 'reminder' || 
      insight.priority === 'Critical' || 
      insight.priority === 'High' ||
      // Fallback to content analysis if category is missing
      (!insight.category && (
        insight.message?.toLowerCase().includes('alert') ||
        insight.message?.toLowerCase().includes('concern') ||
        insight.message?.toLowerCase().includes('warning') ||
        insight.message?.toLowerCase().includes('reminder') ||
        insight.message?.toLowerCase().includes('focus')
      ))
    );

    const notifications = insightsArray.filter((insight: any) => 
      insight.category === 'notification' ||
      // Fallback to content analysis if category is missing
      (!insight.category && (
        insight.message?.toLowerCase().includes('celebration') ||
        insight.message?.toLowerCase().includes('achievement') ||
        insight.message?.toLowerCase().includes('success') ||
        insight.message?.toLowerCase().includes('excellent') ||
        insight.message?.toLowerCase().includes('wonderful') ||
        insight.message?.toLowerCase().includes('fantastic') ||
        insight.message?.toLowerCase().includes('thrilled') ||
        insight.message?.toLowerCase().includes('proud') ||
        insight.message?.toLowerCase().includes('amazing')
      ))
    );

    const actionable = insightsArray.filter((insight: any) => 
      insight.category === 'actionable' ||
      (!insight.category && !reminders.includes(insight) && !notifications.includes(insight))
    );

    // Add low stock alerts to reminders
    const lowStockItems = inventoryArray.filter((item: any) => {
      const quantity = parseFloat(item.quantity?.toString() || '0');
      const minStock = parseFloat(item.minStockLevel?.toString() || '5');
      return quantity <= minStock;
    });

    if (lowStockItems.length > 0) {
      reminders.push({
        id: 'stock-alert',
        agentId: 'efficiency-orchestrator',
        message: `⚠️ ${lowStockItems.length} items are running low on stock and need reordering, dear. Let's keep your inventory healthy!`,
        priority: 'High',
        actionable: true,
        recommendations: lowStockItems.slice(0, 3).map((item: any) => `Reorder ${item.itemName} (${item.quantity} left)`),
        timestamp: new Date().toISOString()
      });
    }

    return {
      reminders,
      notifications,
      actionable
    };
  }, [insights, inventoryItems]);

  // Summary metrics
  const summaryMetrics = useMemo(() => ({
    newTips: categorizedInsights.actionable.length + categorizedInsights.notifications.length,
    tasksDone: categorizedInsights.notifications.length,
    needsAttention: categorizedInsights.reminders.length
  }), [categorizedInsights]);

  // Refresh insights manually
  const refreshInsights = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ 
      queryKey: ['/api/ai-agent-insights'] 
    });
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // Filter insights by selected agent
  const getFilteredInsights = (insights: any[]) => {
    if (!selectedAgent) return insights;
    return insights.filter(insight => insight.agentId === selectedAgent);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-500" />
          <p className="text-gray-600">Loading your business insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span className="text-2xl">👋</span>
            Your Business Helper
          </h1>
          <p className="text-gray-600 mt-1">Get friendly advice to help your business grow and thrive</p>
        </div>
        <div className="flex items-center gap-3">
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
            className="w-auto"
          />
          <Button
            onClick={refreshInsights}
            disabled={isRefreshing}
            size="sm"
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Get New Tips
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-700">New Tips</p>
                <p className="text-3xl font-bold text-blue-900">{summaryMetrics.newTips}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Lightbulb className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-700">Tasks Done</p>
                <p className="text-3xl font-bold text-green-900">{summaryMetrics.tasksDone}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-700">Needs Attention</p>
                <p className="text-3xl font-bold text-amber-900">{summaryMetrics.needsAttention}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-full">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedAgent === null ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedAgent(null)}
          className="flex items-center gap-2"
        >
          <Filter className="h-4 w-4" />
          All Agents
        </Button>
        {AI_AGENTS.map((agent) => (
          <Button
            key={agent.id}
            variant={selectedAgent === agent.id ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedAgent(agent.id)}
            className="flex items-center gap-2"
          >
            <span>{agent.emoji}</span>
            {agent.name}
          </Button>
        ))}
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Star className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="reminders" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Needs Attention ({categorizedInsights.reminders.length})
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Great News ({categorizedInsights.notifications.length})
          </TabsTrigger>
          <TabsTrigger value="actionable" className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            Smart Tips ({categorizedInsights.actionable.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="grid gap-6">
            {/* Priority Reminders */}
            {getFilteredInsights(categorizedInsights.reminders).length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Priority Items
                </h3>
                <div className="grid gap-4">
                  {getFilteredInsights(categorizedInsights.reminders).slice(0, 2).map((insight) => (
                    <InsightCard key={insight.id} insight={insight} type="reminder" />
                  ))}
                </div>
              </div>
            )}

            {/* Latest Achievements */}
            {getFilteredInsights(categorizedInsights.notifications).length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Recent Wins
                </h3>
                <div className="grid gap-4">
                  {getFilteredInsights(categorizedInsights.notifications).slice(0, 2).map((insight) => (
                    <InsightCard key={insight.id} insight={insight} type="notification" />
                  ))}
                </div>
              </div>
            )}

            {/* Top Recommendations */}
            {getFilteredInsights(categorizedInsights.actionable).length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-blue-500" />
                  Smart Recommendations
                </h3>
                <div className="grid gap-4">
                  {getFilteredInsights(categorizedInsights.actionable).slice(0, 3).map((insight) => (
                    <InsightCard key={insight.id} insight={insight} type="actionable" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="reminders" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {getFilteredInsights(categorizedInsights.reminders).length > 0 ? (
              getFilteredInsights(categorizedInsights.reminders).map((insight) => (
                <InsightCard key={insight.id} insight={insight} type="reminder" />
              ))
            ) : (
              <Card className="bg-green-50 border-green-200">
                <CardContent className="p-8 text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-green-900 mb-2">All Good!</h3>
                  <p className="text-green-700">No urgent items need your attention right now. Keep up the great work!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {getFilteredInsights(categorizedInsights.notifications).length > 0 ? (
              getFilteredInsights(categorizedInsights.notifications).map((insight) => (
                <InsightCard key={insight.id} insight={insight} type="notification" />
              ))
            ) : (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-8 text-center">
                  <Star className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">Building Success</h3>
                  <p className="text-blue-700">Your achievements will appear here as your business grows. Keep working hard!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="actionable" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {getFilteredInsights(categorizedInsights.actionable).length > 0 ? (
              getFilteredInsights(categorizedInsights.actionable).map((insight) => (
                <InsightCard key={insight.id} insight={insight} type="actionable" />
              ))
            ) : (
              <Card className="bg-purple-50 border-purple-200">
                <CardContent className="p-8 text-center">
                  <Lightbulb className="h-12 w-12 text-purple-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-purple-900 mb-2">Ready for Insights</h3>
                  <p className="text-purple-700">Smart recommendations will appear here based on your business data and performance.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}