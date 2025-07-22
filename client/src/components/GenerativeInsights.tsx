import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Lightbulb, TrendingUp, Target, Network, Gem, Sparkles, Clock, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DateRangeSelector, type DateRange } from "@/components/ui/date-range-selector";
import { formatCurrency } from "@/lib/utils";

interface GenerativeInsight {
  id: string;
  type: "pattern_discovery" | "predictive_scenario" | "strategic_hypothesis" | "cross_functional_synthesis" | "opportunity_generation";
  title: string;
  narrative: string;
  confidence: number;
  dataSource: string[];
  generatedActions: {
    action: string;
    priority: "high" | "medium" | "low";
    estimatedImpact: string;
    timeframe: string;
  }[];
  relatedInsights?: string[];
  createdAt: Date;
  agentPersona: "cash-flow-guardian" | "profit-maximizer" | "sales-coach" | "efficiency-orchestrator";
}

const INSIGHT_TYPES = {
  pattern_discovery: {
    icon: Brain,
    label: "Pattern Discovery",
    description: "Hidden patterns in your business data",
    color: "from-blue-500 to-cyan-600",
    bgColor: "bg-blue-50",
    textColor: "text-blue-700"
  },
  predictive_scenario: {
    icon: TrendingUp,
    label: "Future Scenarios",
    description: "Predictions for your business future",
    color: "from-green-500 to-emerald-600",
    bgColor: "bg-green-50",
    textColor: "text-green-700"
  },
  strategic_hypothesis: {
    icon: Target,
    label: "Strategic Ideas",
    description: "Growth hypotheses to test",
    color: "from-purple-500 to-pink-600",
    bgColor: "bg-purple-50",
    textColor: "text-purple-700"
  },
  cross_functional_synthesis: {
    icon: Network,
    label: "Cross-Function",
    description: "Connections across business areas",
    color: "from-orange-500 to-red-600",
    bgColor: "bg-orange-50",
    textColor: "text-orange-700"
  },
  opportunity_generation: {
    icon: Gem,
    label: "Opportunities",
    description: "Hidden opportunities to explore",
    color: "from-indigo-500 to-purple-600",
    bgColor: "bg-indigo-50",
    textColor: "text-indigo-700"
  }
};

const AGENT_COLORS = {
  "cash-flow-guardian": { bgColor: "bg-green-50", textColor: "text-green-700" },
  "profit-maximizer": { bgColor: "bg-blue-50", textColor: "text-blue-700" },
  "sales-coach": { bgColor: "bg-purple-50", textColor: "text-purple-700" },
  "efficiency-orchestrator": { bgColor: "bg-orange-50", textColor: "text-orange-700" }
};

export function GenerativeInsights() {
  const queryClient = useQueryClient();
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date()
  });
  const [selectedType, setSelectedType] = useState<string>("all");
  const [completedActions, setCompletedActions] = useState<Set<string>>(new Set());

  // Fetch all generative insights
  const { data: allInsights = [], isLoading, error } = useQuery<GenerativeInsight[]>({
    queryKey: ["/api/ai/generative-insights", dateRange],
    queryFn: async () => {
      const params = new URLSearchParams({
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString()
      });
      const response = await fetch(`/api/ai/generative-insights?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch generative insights");
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });

  // Filter insights by type
  const filteredInsights = selectedType === "all" 
    ? allInsights 
    : allInsights.filter(insight => insight.type === selectedType);

  // Mark action as completed
  const handleActionComplete = (insightId: string, actionIndex: number) => {
    const actionId = `${insightId}_${actionIndex}`;
    setCompletedActions(prev => new Set([...prev, actionId]));
  };

  // Refresh insights
  const refreshMutation = useMutation({
    mutationFn: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/ai/generative-insights"] });
    }
  });

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-green-100 text-green-800";
    if (confidence >= 0.6) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <div>
                <h3 className="font-medium text-red-800">Unable to Generate Insights</h3>
                <p className="text-red-700 text-sm mt-1">
                  There was an error generating your business insights. Please check your OpenAI API configuration.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            Generative Business Insights
          </h1>
          <p className="text-slate-600 mt-2">
            AI-powered insights that discover patterns, predict scenarios, and generate strategic opportunities
          </p>
        </div>
        <div className="flex items-center gap-3">
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
            maxDate={new Date()}
          />
          <Button 
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending || isLoading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Insight Type Tabs */}
      <Tabs value={selectedType} onValueChange={setSelectedType} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all">All Insights</TabsTrigger>
          {Object.entries(INSIGHT_TYPES).map(([type, config]) => (
            <TabsTrigger key={type} value={type} className="flex items-center gap-2">
              <config.icon className="h-4 w-4" />
              {config.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedType} className="mt-6">
          {isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="h-3 bg-slate-200 rounded"></div>
                      <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredInsights.length === 0 ? (
            <Card className="border-dashed border-2 border-slate-200">
              <CardContent className="p-12 text-center">
                <Brain className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No Insights Available</h3>
                <p className="text-slate-600 mb-4">
                  {selectedType === "all" 
                    ? "Try adjusting your date range or ensure you have business data for the selected period."
                    : `No ${INSIGHT_TYPES[selectedType as keyof typeof INSIGHT_TYPES]?.label} insights found for this period.`
                  }
                </p>
                <Button onClick={() => refreshMutation.mutate()} disabled={refreshMutation.isPending}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
                  Generate Insights
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredInsights.map((insight) => {
                const typeConfig = INSIGHT_TYPES[insight.type];
                const agentColors = AGENT_COLORS[insight.agentPersona];
                const TypeIcon = typeConfig.icon;

                return (
                  <Card key={insight.id} className="hover:shadow-lg transition-shadow duration-200">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg bg-gradient-to-br ${typeConfig.color}`}>
                            <TypeIcon className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-lg leading-tight">{insight.title}</CardTitle>
                            <CardDescription className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className={typeConfig.textColor}>
                                {typeConfig.label}
                              </Badge>
                              <Badge variant="outline" className={agentColors.textColor}>
                                {insight.agentPersona.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </Badge>
                            </CardDescription>
                          </div>
                        </div>
                        <Badge className={getConfidenceColor(insight.confidence)}>
                          {Math.round(insight.confidence * 100)}% confident
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {/* Narrative */}
                      <div className={`p-4 rounded-lg ${typeConfig.bgColor}`}>
                        <p className={`text-sm leading-relaxed ${typeConfig.textColor}`}>
                          {insight.narrative}
                        </p>
                      </div>

                      {/* Generated Actions */}
                      {insight.generatedActions && insight.generatedActions.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="font-medium text-slate-900 flex items-center gap-2">
                            <Target className="h-4 w-4" />
                            Recommended Actions
                          </h4>
                          <div className="space-y-2">
                            {insight.generatedActions.map((action, index) => {
                              const actionId = `${insight.id}_${index}`;
                              const isCompleted = completedActions.has(actionId);

                              return (
                                <div 
                                  key={index}
                                  className={`p-3 border rounded-lg transition-colors ${
                                    isCompleted ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1">
                                      <p className={`text-sm ${isCompleted ? 'line-through text-slate-500' : 'text-slate-700'}`}>
                                        {action.action}
                                      </p>
                                      <div className="flex items-center gap-3 mt-2">
                                        <Badge size="sm" className={getPriorityColor(action.priority)}>
                                          {action.priority} priority
                                        </Badge>
                                        <span className="text-xs text-slate-500">
                                          Impact: {action.estimatedImpact}
                                        </span>
                                        <span className="text-xs text-slate-500">
                                          Timeline: {action.timeframe}
                                        </span>
                                      </div>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant={isCompleted ? "outline" : "default"}
                                      onClick={() => handleActionComplete(insight.id, index)}
                                      disabled={isCompleted}
                                      className="shrink-0"
                                    >
                                      {isCompleted ? (
                                        <>
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Done
                                        </>
                                      ) : (
                                        "Mark Complete"
                                      )}
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Data Sources */}
                      {insight.dataSource && insight.dataSource.length > 0 && (
                        <div className="pt-3 border-t border-slate-100">
                          <p className="text-xs text-slate-500 flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            Based on: {insight.dataSource.join(", ")} • Generated {new Date(insight.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}