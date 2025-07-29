import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle, Lightbulb, TrendingUp, DollarSign, Users, Zap, RefreshCw, Calendar, Filter, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";

const FOUR_AGENTS = [
  {
    id: "cash-flow-guardian",
    name: "Cash Flow Guardian",
    emoji: "💰",
    description: "Your dedicated financial advisor, watching over your money like a hawk",
    primarySource: "Cash Pulse",
    color: "from-green-400 to-emerald-500",
    icon: DollarSign
  },
  {
    id: "profit-maximizer", 
    name: "Profit Maximizer",
    emoji: "📈",
    description: "Your supportive business coach, always looking for ways to boost your earnings",
    primarySource: "Profit Lens, Business Drivers",
    color: "from-blue-400 to-cyan-500",
    icon: TrendingUp
  },
  {
    id: "sales-coach",
    name: "Sales Coach", 
    emoji: "🚀",
    description: "Your encouraging sales mentor, helping you nurture customer relationships",
    primarySource: "Business Drivers, Profit Lens",
    color: "from-purple-400 to-pink-500",
    icon: Users
  },
  {
    id: "efficiency-orchestrator",
    name: "Efficiency Orchestrator",
    emoji: "⚡",
    description: "Your thoughtful operations specialist, guiding you to smoother processes",
    primarySource: "Stock Tracker, Business Drivers",
    color: "from-orange-400 to-red-500",
    icon: Zap
  }
];

interface AgentInsight {
  id: string;
  agentId: string;
  agentName: string;
  title: string;
  message: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  type: 'concern' | 'insight' | 'notification';
  actionable: boolean;
  quickActions: string[];
  recommendations: string[];
  confidence: number;
  timestamp: string;
  dataPoints: string[];
  source: string;
}

interface InsightCardProps {
  insight: AgentInsight;
}

function InsightCard({ insight }: InsightCardProps) {
  const agent = FOUR_AGENTS.find(a => a.id === insight.agentId);
  const Icon = agent?.icon || Star;

  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'concern':
        return {
          icon: AlertTriangle,
          color: 'text-amber-600',
          bgColor: 'bg-amber-50 border-amber-200',
          title: 'Needs Attention',
          badgeColor: 'bg-amber-100 text-amber-800'
        };
      case 'notification':
        return {
          icon: CheckCircle,
          color: 'text-green-600',
          bgColor: 'bg-green-50 border-green-200',
          title: 'Great News',
          badgeColor: 'bg-green-100 text-green-800'
        };
      case 'insight':
        return {
          icon: Lightbulb,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50 border-blue-200',
          title: 'Smart Tip',
          badgeColor: 'bg-blue-100 text-blue-800'
        };
      default:
        return {
          icon: Lightbulb,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50 border-gray-200',
          title: 'Insight',
          badgeColor: 'bg-gray-100 text-gray-800'
        };
    }
  };

  const typeConfig = getTypeConfig(insight.type);
  const TypeIcon = typeConfig.icon;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'bg-red-100 text-red-800';
      case 'High': return 'bg-orange-100 text-orange-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className={`transition-all duration-200 hover:shadow-md ${typeConfig.bgColor}`}>
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          {/* Agent Icon */}
          <div className={`p-3 rounded-full bg-gradient-to-r ${agent?.color || 'from-gray-400 to-gray-500'}`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
          
          <div className="flex-1 space-y-3">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <span className="text-lg">{agent?.emoji}</span>
                    {agent?.name}
                  </h4>
                  <Badge className={typeConfig.badgeColor}>{typeConfig.title}</Badge>
                </div>
                <p className="text-sm text-gray-600">From {insight.source}</p>
              </div>
              <Badge className={getPriorityColor(insight.priority)}>{insight.priority}</Badge>
            </div>

            {/* Message */}
            <p className="text-gray-800 leading-relaxed">{insight.message}</p>

            {/* Data Points */}
            {insight.dataPoints && insight.dataPoints.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {insight.dataPoints.slice(0, 4).map((point, index) => (
                  <span key={index} className="text-xs bg-white/70 px-2 py-1 rounded-md border border-gray-200">
                    {point}
                  </span>
                ))}
              </div>
            )}

            {/* Quick Actions */}
            {insight.quickActions && insight.quickActions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {insight.quickActions.slice(0, 3).map((action, index) => (
                  <Button
                    key={index}
                    size="sm"
                    variant="outline"
                    className="text-xs h-7"
                    onClick={() => console.log(`Quick action: ${action}`)}
                  >
                    {action}
                  </Button>
                ))}
              </div>
            )}

            {/* Recommendations */}
            {insight.recommendations && insight.recommendations.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-700">Recommendations:</p>
                <ul className="space-y-1">
                  {insight.recommendations.slice(0, 2).map((rec, index) => (
                    <li key={index} className="text-xs text-gray-600 flex items-start gap-1">
                      <span className="text-gray-400 mt-0.5">•</span>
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

interface FourAgentsDashboardProps {
  onDateRangeChange?: (dateRange: { start: Date; end: Date }) => void;
}

export function FourAgentsDashboard({ onDateRangeChange }: FourAgentsDashboardProps) {
  // Initialize with current month (July 2025) to match DateRangeSelector "This Month"
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    // July 1st, 2025 00:00:00 UTC
    const start = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
    
    // July 31st, 2025 23:59:59 UTC (get last day of July)
    const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const end = new Date(Date.UTC(year, month, lastDayOfMonth, 23, 59, 59, 999));
    
    return { start, end };
  });

  const [activeFilter, setActiveFilter] = useState<'all' | 'new-insights' | 'tasks-done' | 'needs-attention'>('all');
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Notify parent component when date range changes
  useEffect(() => {
    onDateRangeChange?.(dateRange);
  }, [dateRange, onDateRangeChange]);

  // Fetch AI insights based on current date range
  const { data: insights = [], isLoading, error } = useQuery({
    queryKey: ['/api/ai-agent-insights', dateRange.start.toISOString(), dateRange.end.toISOString()],
    queryFn: async () => {
      const start = dateRange.start.toISOString();
      const end = dateRange.end.toISOString();
      const response = await fetch(`/api/ai-agent-insights?start=${start}&end=${end}`);
      if (!response.ok) {
        throw new Error('Failed to fetch insights');
      }
      return response.json();
    },
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Categorize insights by type using the type field from the Four Agents System
  const categorizedInsights = useMemo(() => {
    const insightsArray = Array.isArray(insights) ? insights : [];
    
    const concerns = insightsArray.filter((insight: AgentInsight) => insight.type === 'concern');
    const notifications = insightsArray.filter((insight: AgentInsight) => insight.type === 'notification');
    const actionableInsights = insightsArray.filter((insight: AgentInsight) => insight.type === 'insight');

    return {
      concerns,
      notifications,
      actionableInsights
    };
  }, [insights]);

  // Summary metrics
  const summaryMetrics = useMemo(() => ({
    newInsights: categorizedInsights.actionableInsights.length + categorizedInsights.notifications.length,
    tasksDone: categorizedInsights.notifications.length,
    needsAttention: categorizedInsights.concerns.length
  }), [categorizedInsights]);

  // Refresh insights manually
  const refreshInsights = async () => {
    setIsRefreshing(true);
    // Invalidate the specific query with current date range parameters
    await queryClient.invalidateQueries({ 
      queryKey: ['/api/ai-agent-insights', dateRange.start.toISOString(), dateRange.end.toISOString()] 
    });
    // Also invalidate all ai-agent-insights queries to be safe
    await queryClient.invalidateQueries({ 
      predicate: (query) => query.queryKey[0] === '/api/ai-agent-insights'
    });
    // Force refetch with updated cache
    await queryClient.refetchQueries({
      queryKey: ['/api/ai-agent-insights', dateRange.start.toISOString(), dateRange.end.toISOString()]
    });
    setTimeout(() => setIsRefreshing(false), 1500);
  };

  // Filter insights by selected agent and active filter
  const getFilteredInsights = () => {
    let baseInsights: AgentInsight[] = [];
    
    // Apply primary filter based on active card
    switch (activeFilter) {
      case 'needs-attention':
        baseInsights = categorizedInsights.concerns;
        break;
      case 'tasks-done':
        baseInsights = categorizedInsights.notifications;
        break;
      case 'new-insights':
        baseInsights = [...categorizedInsights.actionableInsights, ...categorizedInsights.notifications];
        break;
      default:
        baseInsights = [...categorizedInsights.concerns, ...categorizedInsights.notifications, ...categorizedInsights.actionableInsights];
    }
    
    // Apply secondary filter by agent
    if (selectedAgent) {
      return baseInsights.filter(insight => insight.agentId === selectedAgent);
    }
    
    return baseInsights;
  };

  // Get dynamic heading based on active filters
  const getDynamicHeading = () => {
    const agentName = selectedAgent 
      ? FOUR_AGENTS.find(a => a.id === selectedAgent)?.name 
      : null;
    
    const filterName = {
      'needs-attention': 'Insights Needing Your Attention',
      'tasks-done': 'Your Recent Achievements',
      'new-insights': 'New Strategic Insights',
      'all': 'Strategic Recommendations'
    }[activeFilter];
    
    if (agentName && activeFilter !== 'all') {
      return `${agentName} ${filterName}`;
    } else if (agentName) {
      return `${agentName} Insights`;
    } else {
      return filterName;
    }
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
          <p className="text-gray-600 mt-1">Get friendly advice from your AI business advisors</p>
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

      {/* Clickable Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card 
          className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
            activeFilter === 'new-insights' 
              ? 'bg-blue-100 border-blue-300 ring-2 ring-blue-200' 
              : 'bg-blue-50 border-blue-200 hover:bg-blue-100'
          }`}
          onClick={() => setActiveFilter(activeFilter === 'new-insights' ? 'all' : 'new-insights')}
        >
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Lightbulb className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-900">{summaryMetrics.newInsights}</p>
                <p className="text-sm text-blue-700">New Insights</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
            activeFilter === 'tasks-done' 
              ? 'bg-green-100 border-green-300 ring-2 ring-green-200' 
              : 'bg-green-50 border-green-200 hover:bg-green-100'
          }`}
          onClick={() => setActiveFilter(activeFilter === 'tasks-done' ? 'all' : 'tasks-done')}
        >
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-900">{summaryMetrics.tasksDone}</p>
                <p className="text-sm text-green-700">Tasks Done</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
            activeFilter === 'needs-attention' 
              ? 'bg-amber-100 border-amber-300 ring-2 ring-amber-200' 
              : 'bg-amber-50 border-amber-200 hover:bg-amber-100'
          }`}
          onClick={() => setActiveFilter(activeFilter === 'needs-attention' ? 'all' : 'needs-attention')}
        >
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-900">{summaryMetrics.needsAttention}</p>
                <p className="text-sm text-amber-700">Needs Attention</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Filter Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => setSelectedAgent(null)}
          variant={selectedAgent === null ? "default" : "outline"}
          size="sm"
          className="flex items-center gap-2"
        >
          <Filter className="h-4 w-4" />
          All Agents
        </Button>
        {FOUR_AGENTS.map((agent) => {
          const Icon = agent.icon;
          return (
            <Button
              key={agent.id}
              onClick={() => setSelectedAgent(agent.id)}
              variant={selectedAgent === agent.id ? "default" : "outline"}
              size="sm"
              className="flex items-center gap-2"
            >
              <span>{agent.emoji}</span>
              {agent.name}
            </Button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="space-y-6">
        {/* Dynamic Strategic Recommendations Section */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{getDynamicHeading()}</h3>
          <div className="flex items-center gap-2">
            {activeFilter !== 'all' && (
              <Button
                onClick={() => setActiveFilter('all')}
                size="sm"
                variant="outline"
                className="text-xs"
              >
                Show All
              </Button>
            )}
            <Badge className="bg-gray-100 text-gray-800">
              {getFilteredInsights().length} insights
            </Badge>
          </div>
        </div>

        {/* Insights Display */}
        {getFilteredInsights().length === 0 ? (
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-8 text-center">
              <Star className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-semibold text-gray-900 mb-2">
                {activeFilter === 'needs-attention' ? 'All Good!' : 
                 activeFilter === 'tasks-done' ? 'Keep Going!' : 
                 activeFilter === 'new-insights' ? 'Stay Tuned!' : 'No Insights Yet'}
              </h4>
              <p className="text-gray-600">
                {activeFilter === 'needs-attention' ? 'No concerns detected. Your business is running smoothly!' :
                 activeFilter === 'tasks-done' ? 'Great achievements are on the way. Keep up the good work!' :
                 activeFilter === 'new-insights' ? 'New insights will appear here as your business grows.' :
                 selectedAgent ? `${FOUR_AGENTS.find(a => a.id === selectedAgent)?.name} will provide insights based on your business data.` :
                 'Your AI agents will provide insights based on your business data.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {getFilteredInsights().map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}