import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { Brain, AlertTriangle, TrendingUp, Zap } from "lucide-react";

interface AIUsageData {
  currentUsage: number;
  monthlyLimit: number;
  resetDate: string;
  costEstimate: number;
  recentRequests: Array<{
    timestamp: string;
    type: string;
    tokens: number;
    cost: number;
  }>;
}

export default function AIUsageMonitor() {
  const { user } = useAuth();

  const { data: aiUsage, isLoading } = useQuery({
    queryKey: ["/api/ai/usage", user?.id],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/ai/usage");
      return await res.json() as AIUsageData;
    },
    enabled: !!user,
    refetchInterval: 60000, // Refetch every minute
  });

  if (isLoading || !aiUsage) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 animate-pulse" />
            <span className="text-sm">Loading AI usage...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const usagePercentage = (aiUsage.currentUsage / aiUsage.monthlyLimit) * 100;
  const isNearLimit = usagePercentage > 80;
  const isOverLimit = usagePercentage >= 100;

  const getProgressColor = () => {
    if (isOverLimit) return "bg-red-500";
    if (isNearLimit) return "bg-yellow-500";
    return "bg-blue-500";
  };

  const getStatusBadge = () => {
    if (isOverLimit) {
      return <Badge variant="destructive">Limit Exceeded</Badge>;
    }
    if (isNearLimit) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Near Limit</Badge>;
    }
    return <Badge variant="default">Active</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Usage Overview Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg">AI Usage Monitor</CardTitle>
            </div>
            {getStatusBadge()}
          </div>
          <CardDescription>
            Track your AI assistance usage and costs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Usage Progress */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Monthly Usage</span>
              <span className="font-medium">
                {aiUsage.currentUsage} / {aiUsage.monthlyLimit} requests
              </span>
            </div>
            <Progress 
              value={Math.min(usagePercentage, 100)} 
              className="h-2"
            />
            <div className="text-xs text-gray-500 mt-1">
              Resets on {new Date(aiUsage.resetDate).toLocaleDateString()}
            </div>
          </div>

          {/* Cost Estimate */}
          <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">Estimated Cost</span>
            </div>
            <span className="text-lg font-semibold">
              ${aiUsage.costEstimate.toFixed(2)}
            </span>
          </div>

          {/* Usage Breakdown */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="text-center p-2 bg-blue-50 rounded">
              <div className="font-semibold text-blue-600">
                {Math.max(0, aiUsage.monthlyLimit - aiUsage.currentUsage)}
              </div>
              <div className="text-gray-600">Remaining</div>
            </div>
            <div className="text-center p-2 bg-purple-50 rounded">
              <div className="font-semibold text-purple-600">
                {aiUsage.recentRequests.length}
              </div>
              <div className="text-gray-600">Today</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      {isOverLimit && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>AI Usage Limit Exceeded</AlertTitle>
          <AlertDescription>
            You've reached your monthly AI usage limit. Contact your administrator to increase your limit or wait until {new Date(aiUsage.resetDate).toLocaleDateString()} for reset.
          </AlertDescription>
        </Alert>
      )}

      {isNearLimit && !isOverLimit && (
        <Alert>
          <Zap className="h-4 w-4" />
          <AlertTitle>Approaching Usage Limit</AlertTitle>
          <AlertDescription>
            You've used {usagePercentage.toFixed(0)}% of your monthly AI limit. Consider managing your usage to avoid service interruption.
          </AlertDescription>
        </Alert>
      )}

      {/* Recent Activity */}
      {aiUsage.recentRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent AI Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {aiUsage.recentRequests.slice(0, 5).map((request, index) => (
                <div key={index} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                  <div>
                    <span className="capitalize font-medium">{request.type.replace('_', ' ')}</span>
                    <span className="text-gray-500 ml-2">
                      {new Date(request.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{request.tokens} tokens</div>
                    <div className="text-gray-500">${request.cost.toFixed(3)}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Hook to check if user can make AI requests
export function useAIUsageCheck() {
  const { user } = useAuth();
  
  const { data: aiUsage } = useQuery({
    queryKey: ["/api/ai/usage", user?.id],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/ai/usage");
      return await res.json() as AIUsageData;
    },
    enabled: !!user,
  });

  const canMakeRequest = aiUsage ? aiUsage.currentUsage < aiUsage.monthlyLimit : true;
  const remainingRequests = aiUsage ? Math.max(0, aiUsage.monthlyLimit - aiUsage.currentUsage) : 0;

  return {
    canMakeRequest,
    remainingRequests,
    isNearLimit: aiUsage ? (aiUsage.currentUsage / aiUsage.monthlyLimit) > 0.8 : false,
    usage: aiUsage
  };
}