import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  DollarSign, 
  Wallet, 
  Package, 
  FileText,
  BarChart3,
  RefreshCw
} from "lucide-react";

interface BusinessMetrics {
  cashFlowHealth: {
    netCashFlow: number;
    totalInflow: number;
    totalOutflow: number;
    cashFlowRatio: number;
    healthStatus: 'Critical' | 'Poor' | 'Fair' | 'Good' | 'Excellent';
  };
  profitability: {
    totalRevenue: number;
    totalExpenses: number;
    grossProfit: number;
    profitMargin: number;
    monthlyGrowth: number;
  };
  inventory: {
    totalValue: number;
    totalItems: number;
    lowStockAlerts: number;
    fastMovingItems: string[];
    slowMovingItems: string[];
  };
  receivables: {
    totalOutstanding: number;
    avgCollectionDays: number;
    overdueAmount: number;
    collectionEfficiency: number;
  };
  businessHealth: {
    overallScore: number;
    riskFactors: string[];
    opportunities: string[];
    recommendations: string[];
  };
}

interface ExecutiveSummary {
  summary: string;
  keyInsights: string[];
  actionItems: string[];
  healthScore: number;
}

export function ExecutiveDashboard() {
  const { data: metrics, isLoading: metricsLoading, refetch: refetchMetrics } = useQuery<BusinessMetrics>({
    queryKey: ["/api/business-metrics"],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useQuery<ExecutiveSummary>({
    queryKey: ["/api/executive-summary"],
    refetchInterval: 5 * 60 * 1000,
  });

  const isLoading = metricsLoading || summaryLoading;

  const getHealthStatusColor = (status: string) => {
    switch (status) {
      case 'Excellent': return 'text-green-600 bg-green-50';
      case 'Good': return 'text-blue-600 bg-blue-50';
      case 'Fair': return 'text-yellow-600 bg-yellow-50';
      case 'Poor': return 'text-orange-600 bg-orange-50';
      case 'Critical': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'Excellent':
      case 'Good':
        return <CheckCircle className="h-4 w-4" />;
      case 'Fair':
        return <AlertTriangle className="h-4 w-4" />;
      case 'Poor':
      case 'Critical':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <BarChart3 className="h-4 w-4" />;
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString()}`;

  const handleRefresh = () => {
    refetchMetrics();
    refetchSummary();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading business analytics...</p>
        </div>
      </div>
    );
  }

  if (!metrics || !summary) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
        <p className="text-gray-600 mb-4">Add some business transactions to see your analytics dashboard.</p>
        <Button onClick={handleRefresh} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Data
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Executive Dashboard</h1>
          <p className="text-gray-600">Comprehensive business health overview</p>
        </div>
        <Button onClick={handleRefresh} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Executive Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Executive Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-gray-700">{summary.summary}</p>
              <Badge 
                variant={summary.healthScore >= 80 ? "default" : summary.healthScore >= 60 ? "secondary" : "destructive"}
                className="ml-4"
              >
                {summary.healthScore}/100
              </Badge>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">Key Insights</h4>
              <ul className="space-y-1">
                {summary.keyInsights.map((insight, index) => (
                  <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    {insight}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-medium mb-2">Action Items</h4>
              <ul className="space-y-1">
                {summary.actionItems.map((item, index) => (
                  <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-orange-500 mt-1">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Cash Flow Health */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Cash Flow Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {formatCurrency(metrics.cashFlowHealth.netCashFlow)}
                </span>
                <Badge className={getHealthStatusColor(metrics.cashFlowHealth.healthStatus)}>
                  {getHealthIcon(metrics.cashFlowHealth.healthStatus)}
                  {metrics.cashFlowHealth.healthStatus}
                </Badge>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div>Inflow: {formatCurrency(metrics.cashFlowHealth.totalInflow)}</div>
                <div>Outflow: {formatCurrency(metrics.cashFlowHealth.totalOutflow)}</div>
                <div>Ratio: {metrics.cashFlowHealth.cashFlowRatio.toFixed(2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profitability */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Profitability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {metrics.profitability.profitMargin.toFixed(1)}%
                </span>
                <Badge variant={metrics.profitability.profitMargin > 15 ? "default" : metrics.profitability.profitMargin > 5 ? "secondary" : "destructive"}>
                  {metrics.profitability.monthlyGrowth > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {metrics.profitability.monthlyGrowth.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div>Revenue: {formatCurrency(metrics.profitability.totalRevenue)}</div>
                <div>Expenses: {formatCurrency(metrics.profitability.totalExpenses)}</div>
                <div>Profit: {formatCurrency(metrics.profitability.grossProfit)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Inventory */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4" />
              Inventory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {formatCurrency(metrics.inventory.totalValue)}
                </span>
                <Badge variant={metrics.inventory.lowStockAlerts > 0 ? "destructive" : "default"}>
                  {metrics.inventory.totalItems} items
                </Badge>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div>Low Stock: {metrics.inventory.lowStockAlerts} items</div>
                {metrics.inventory.fastMovingItems.length > 0 && (
                  <div>Fast Moving: {metrics.inventory.fastMovingItems.slice(0, 2).join(', ')}</div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Receivables */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Receivables
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {formatCurrency(metrics.receivables.totalOutstanding)}
                </span>
                <Badge variant={metrics.receivables.collectionEfficiency > 80 ? "default" : "secondary"}>
                  {metrics.receivables.collectionEfficiency.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div>Overdue: {formatCurrency(metrics.receivables.overdueAmount)}</div>
                <div>Avg Collection: {metrics.receivables.avgCollectionDays} days</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Business Health Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Business Health Score
          </CardTitle>
          <CardDescription>
            Overall business performance indicator
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="text-3xl font-bold">
                  {metrics.businessHealth.overallScore}/100
                </div>
                <div className="text-sm text-gray-500">
                  {metrics.businessHealth.overallScore >= 80 ? 'Excellent' :
                   metrics.businessHealth.overallScore >= 60 ? 'Good' :
                   metrics.businessHealth.overallScore >= 40 ? 'Fair' : 'Needs Improvement'}
                </div>
              </div>
              <div className="w-32">
                <Progress 
                  value={metrics.businessHealth.overallScore} 
                  className="h-3"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Risk Factors */}
              {metrics.businessHealth.riskFactors.length > 0 && (
                <div>
                  <h4 className="font-medium text-red-700 mb-2 flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4" />
                    Risk Factors
                  </h4>
                  <ul className="space-y-1">
                    {metrics.businessHealth.riskFactors.map((risk, index) => (
                      <li key={index} className="text-sm text-red-600 flex items-start gap-2">
                        <span className="text-red-500 mt-1">•</span>
                        {risk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Opportunities */}
              {metrics.businessHealth.opportunities.length > 0 && (
                <div>
                  <h4 className="font-medium text-green-700 mb-2 flex items-center gap-1">
                    <CheckCircle className="h-4 w-4" />
                    Opportunities
                  </h4>
                  <ul className="space-y-1">
                    {metrics.businessHealth.opportunities.map((opportunity, index) => (
                      <li key={index} className="text-sm text-green-600 flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        {opportunity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}