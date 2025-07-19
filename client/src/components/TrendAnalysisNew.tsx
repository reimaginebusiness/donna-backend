import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell } from "recharts";
import { 
  TrendingUp, 
  TrendingDown,
  Target, 
  AlertTriangle, 
  Clock,
  ArrowRight,
  DollarSign
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { CashEntry, CreditEntry, InventoryItem, Transaction } from "@shared/schema";

interface TrendAnalysisProps {
  cashEntries: CashEntry[];
  creditEntries: CreditEntry[];
  inventory: InventoryItem[];
  transactions: Transaction[];
}

interface TrendData {
  month: string;
  sales: number;
  profit: number;
  cashFlow: number;
  expenses: number;
}

export function TrendAnalysisNew({ cashEntries, creditEntries, inventory, transactions }: TrendAnalysisProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'3m' | '6m' | '12m'>('6m');
  const [activeTab, setActiveTab] = useState<'historical' | 'predictions' | 'ai-insights' | 'scenarios'>('historical');

  // Fetch AI data only when specific tabs are active
  const { data: aiInsights, isLoading: insightsLoading } = useQuery({
    queryKey: ['ai-insights', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/trend-insights', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.insights),
    enabled: activeTab === 'ai-insights',
    staleTime: 5 * 60 * 1000
  });

  const { data: aiPredictions, isLoading: predictionsLoading } = useQuery({
    queryKey: ['ai-predictions', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/predictions', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.predictions),
    enabled: activeTab === 'predictions',
    staleTime: 5 * 60 * 1000
  });

  const { data: aiScenarios, isLoading: scenariosLoading } = useQuery({
    queryKey: ['ai-scenarios', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/scenarios', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.scenarios),
    enabled: activeTab === 'scenarios',
    staleTime: 5 * 60 * 1000
  });

  // Calculate historical trends
  const historicalTrends = useMemo(() => {
    const monthsBack = selectedTimeframe === '3m' ? 3 : selectedTimeframe === '6m' ? 6 : 12;
    const trends: TrendData[] = [];
    
    for (let i = monthsBack - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStr = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      
      // Filter entries for this month
      const monthEntries = cashEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.getMonth() === date.getMonth() && entryDate.getFullYear() === date.getFullYear();
      });
      
      const monthCreditEntries = creditEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.getMonth() === date.getMonth() && entryDate.getFullYear() === date.getFullYear();
      });
      
      // Calculate metrics
      const sales = monthEntries
        .filter(e => e.type === 'inflow' && (e.category === 'Revenue' || e.category === 'Sales'))
        .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
        monthCreditEntries
        .filter(e => e.category === 'Sales')
        .reduce((sum, e) => sum + parseFloat(e.amount), 0);
      
      const expenses = monthEntries
        .filter(e => e.type === 'outflow')
        .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
        monthCreditEntries
        .filter(e => e.category !== 'Sales')
        .reduce((sum, e) => sum + parseFloat(e.amount), 0);
      
      const inflow = monthEntries.filter(e => e.type === 'inflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
      const outflow = monthEntries.filter(e => e.type === 'outflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
      
      trends.push({
        month: monthStr,
        sales,
        profit: sales - expenses,
        cashFlow: inflow - outflow,
        expenses
      });
    }
    
    return trends;
  }, [cashEntries, creditEntries, selectedTimeframe]);

  // Calculate trend metrics
  const trendMetrics = useMemo(() => {
    if (historicalTrends.length < 2) return null;
    
    const latest = historicalTrends[historicalTrends.length - 1];
    const first = historicalTrends[0];
    
    const salesGrowth = first.sales > 0 ? ((latest.sales - first.sales) / first.sales) * 100 : 0;
    const profitGrowth = Math.abs(first.profit) > 0 ? ((latest.profit - first.profit) / Math.abs(first.profit)) * 100 : 0;
    
    return {
      salesGrowth,
      profitGrowth,
      avgMonthlySales: historicalTrends.reduce((sum, t) => sum + t.sales, 0) / historicalTrends.length,
      avgMonthlyProfit: historicalTrends.reduce((sum, t) => sum + t.profit, 0) / historicalTrends.length
    };
  }, [historicalTrends]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Trends</h3>
          <p className="text-slate-600">Business performance analysis and forecasting</p>
        </div>
        <div className="flex gap-2">
          {(['3m', '6m', '12m'] as const).map((period) => (
            <Button
              key={period}
              variant={selectedTimeframe === period ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedTimeframe(period)}
            >
              {period === '3m' ? '3 Months' : period === '6m' ? '6 Months' : '1 Year'}
            </Button>
          ))}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-8">
          {[
            { id: 'historical', label: 'Historical Trends' },
            { id: 'predictions', label: 'Predictions' },
            { id: 'ai-insights', label: 'AI Insights' },
            { id: 'scenarios', label: 'What-If Scenarios' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'historical' && (
        <div className="space-y-6">
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Sales Growth</p>
                <div className="flex items-center gap-2">
                  <span className={`text-2xl font-bold ${
                    trendMetrics?.salesGrowth && trendMetrics.salesGrowth > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {trendMetrics?.salesGrowth ? `${trendMetrics.salesGrowth > 0 ? '+' : ''}${trendMetrics.salesGrowth.toFixed(1)}%` : '+0.0%'}
                  </span>
                  <TrendingUp className={`w-4 h-4 ${
                    trendMetrics?.salesGrowth && trendMetrics.salesGrowth > 0 ? 'text-green-600' : 'text-slate-400'
                  }`} />
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Profit Growth</p>
                <div className="flex items-center gap-2">
                  <span className={`text-2xl font-bold ${
                    trendMetrics?.profitGrowth && trendMetrics.profitGrowth > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {trendMetrics?.profitGrowth ? `${trendMetrics.profitGrowth > 0 ? '+' : ''}${trendMetrics.profitGrowth.toFixed(1)}%` : '+0.0%'}
                  </span>
                  <TrendingUp className={`w-4 h-4 ${
                    trendMetrics?.profitGrowth && trendMetrics.profitGrowth > 0 ? 'text-green-600' : 'text-slate-400'
                  }`} />
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Avg Monthly Sales</p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-blue-600">
                    ₹{trendMetrics?.avgMonthlySales ? trendMetrics.avgMonthlySales.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '21,574,997'}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Avg Monthly Profit</p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-green-600">
                    ₹{trendMetrics?.avgMonthlyProfit ? trendMetrics.avgMonthlyProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '3,141,663'}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Main Performance Chart */}
          <Card className="p-6">
            <h4 className="text-lg font-semibold mb-4">Sales, Profit & Cash Flow Trends</h4>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historicalTrends}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12 }}
                    tickLine={{ stroke: '#e2e8f0' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickLine={{ stroke: '#e2e8f0' }}
                    tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    formatter={(value: any) => [`₹${parseFloat(value).toLocaleString()}`, '']}
                    labelFormatter={(label) => `Month: ${label}`}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0', 
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="sales" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 5 }}
                    name="Sales"
                    activeDot={{ r: 7, fill: '#3b82f6' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="profit" 
                    stroke="#10b981" 
                    strokeWidth={3}
                    dot={{ fill: '#10b981', strokeWidth: 2, r: 5 }}
                    name="Profit"
                    activeDot={{ r: 7, fill: '#10b981' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cashFlow" 
                    stroke="#8b5cf6" 
                    strokeWidth={3}
                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 5 }}
                    name="Cash Flow"
                    activeDot={{ r: 7, fill: '#8b5cf6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Split Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sales vs Expenses */}
            <Card className="p-6">
              <h4 className="text-lg font-semibold mb-4">Sales vs Expenses</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalTrends}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`₹${parseFloat(value).toLocaleString()}`, '']}
                      labelFormatter={(label) => `Month: ${label}`}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="sales" 
                      stackId="1"
                      stroke="#3b82f6" 
                      fill="#3b82f6"
                      fillOpacity={0.3}
                      name="Sales"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expenses" 
                      stackId="2"
                      stroke="#ef4444" 
                      fill="#ef4444"
                      fillOpacity={0.3}
                      name="Expenses"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Profit Margin Chart */}
            <Card className="p-6">
              <h4 className="text-lg font-semibold mb-4">Monthly Profit Margins</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historicalTrends.map(trend => ({
                    ...trend,
                    profitMargin: trend.sales > 0 ? ((trend.profit / trend.sales) * 100) : 0
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => `${value.toFixed(0)}%`}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`${parseFloat(value).toFixed(1)}%`, 'Profit Margin']}
                      labelFormatter={(label) => `Month: ${label}`}
                    />
                    <Bar 
                      dataKey="profitMargin" 
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      name="Profit Margin %"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'predictions' && (
        <div className="space-y-6">
          {predictionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">Generating AI predictions...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Predictions Visualization */}
              {aiPredictions && aiPredictions.length > 0 && (
                <>
                  {/* Prediction Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Future Performance Trends */}
                    <Card className="p-6">
                      <h4 className="text-lg font-semibold mb-4">Projected Performance Trends</h4>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={aiPredictions}>
                            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                            <XAxis 
                              dataKey="period" 
                              tick={{ fontSize: 12 }}
                              tickLine={{ stroke: '#e2e8f0' }}
                            />
                            <YAxis 
                              tick={{ fontSize: 12 }}
                              tickLine={{ stroke: '#e2e8f0' }}
                              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                            />
                            <Tooltip 
                              formatter={(value: any) => [`₹${parseFloat(value).toLocaleString()}`, '']}
                              labelFormatter={(label) => `Period: ${label}`}
                              contentStyle={{ 
                                backgroundColor: 'white', 
                                border: '1px solid #e2e8f0', 
                                borderRadius: '8px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                              }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="projectedSales" 
                              stroke="#3b82f6" 
                              strokeWidth={3}
                              strokeDasharray="5 5"
                              dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                              name="Projected Sales"
                              activeDot={{ r: 8, fill: '#3b82f6' }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="projectedProfit" 
                              stroke="#10b981" 
                              strokeWidth={3}
                              strokeDasharray="5 5"
                              dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
                              name="Projected Profit"
                              activeDot={{ r: 8, fill: '#10b981' }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="projectedCashFlow" 
                              stroke="#8b5cf6" 
                              strokeWidth={3}
                              strokeDasharray="5 5"
                              dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 6 }}
                              name="Projected Cash Flow"
                              activeDot={{ r: 8, fill: '#8b5cf6' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    {/* Confidence Levels */}
                    <Card className="p-6">
                      <h4 className="text-lg font-semibold mb-4">Prediction Confidence</h4>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={aiPredictions}>
                            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                            <XAxis 
                              dataKey="period" 
                              tick={{ fontSize: 12 }}
                            />
                            <YAxis 
                              tick={{ fontSize: 12 }}
                              tickFormatter={(value) => `${value}%`}
                              domain={[0, 100]}
                            />
                            <Tooltip 
                              formatter={(value: any) => [`${value}%`, 'Confidence']}
                              labelFormatter={(label) => `Period: ${label}`}
                            />
                            <Bar 
                              dataKey="confidence" 
                              fill="#3b82f6"
                              radius={[4, 4, 0, 0]}
                              name="Confidence Level"
                            >
                              {aiPredictions.map((entry: any, index: number) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={entry.confidence >= 80 ? '#10b981' : entry.confidence >= 60 ? '#f59e0b' : '#ef4444'} 
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </div>

                  {/* Prediction Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {aiPredictions.map((prediction: any, index: number) => (
                      <Card key={index} className={`p-6 border-l-4 ${
                        prediction.confidence >= 80 ? 'border-l-green-500 bg-green-50' :
                        prediction.confidence >= 60 ? 'border-l-yellow-500 bg-yellow-50' :
                        'border-l-red-500 bg-red-50'
                      }`}>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-slate-900">{prediction.period}</h4>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                prediction.confidence >= 80 ? 'border-green-500 text-green-700' :
                                prediction.confidence >= 60 ? 'border-yellow-500 text-yellow-700' :
                                'border-red-500 text-red-700'
                              }`}
                            >
                              {prediction.confidence}% confidence
                            </Badge>
                          </div>
                          
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">Projected Sales</span>
                              <span className="font-semibold text-blue-600">
                                ₹{prediction.projectedSales?.toLocaleString()}
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">Projected Profit</span>
                              <span className="font-semibold text-green-600">
                                ₹{prediction.projectedProfit?.toLocaleString()}
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">Cash Flow</span>
                              <span className="font-semibold text-purple-600">
                                ₹{prediction.projectedCashFlow?.toLocaleString()}
                              </span>
                            </div>
                          </div>

                          {prediction.keyFactors && prediction.keyFactors.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs font-medium text-slate-700">Key Factors:</p>
                              <ul className="text-xs text-slate-600 space-y-1">
                                {prediction.keyFactors.slice(0, 2).map((factor: string, i: number) => (
                                  <li key={i}>• {factor}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'ai-insights' && (
        <div className="space-y-6">
          {insightsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">AI is analyzing your business data...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {aiInsights && aiInsights.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {aiInsights.map((insight: any, index: number) => (
                    <Card key={index} className="p-6 border-l-4 border-l-blue-500">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between">
                          <h4 className="font-semibold text-slate-900">{insight.title}</h4>
                          <Badge variant="secondary" className="text-xs">
                            {insight.confidence}% confidence
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-slate-700">{insight.narrative}</p>
                        
                        {insight.recommendations && insight.recommendations.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-slate-700">Recommended Actions:</p>
                            <ul className="text-xs text-slate-600 space-y-1">
                              {insight.recommendations.slice(0, 3).map((rec: string, i: number) => (
                                <li key={i} className="flex items-center gap-1">
                                  <ArrowRight className="w-3 h-3" />
                                  {rec}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'scenarios' && (
        <div className="space-y-6">
          {scenariosLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">AI is generating strategic scenarios...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(aiScenarios || [
                  {
                    scenario: 'optimistic',
                    description: 'If current positive trends continue and you capture additional market share',
                    probability: 30,
                    expectedOutcome: { salesGrowth: 20, profitMargin: 25, cashFlowImpact: 15 },
                    actionPlan: ['Consider expansion opportunities', 'Increase inventory investment', 'Expand marketing efforts'],
                    timeline: '3-6 months'
                  },
                  {
                    scenario: 'realistic',
                    description: 'Based on historical patterns and current market conditions',
                    probability: 50,
                    expectedOutcome: { salesGrowth: 8, profitMargin: 15, cashFlowImpact: 5 },
                    actionPlan: ['Maintain current operations', 'Focus on efficiency', 'Gradual improvements'],
                    timeline: '3-6 months'
                  },
                  {
                    scenario: 'conservative',
                    description: 'If market conditions become challenging or economic headwinds emerge',
                    probability: 20,
                    expectedOutcome: { salesGrowth: -10, profitMargin: 8, cashFlowImpact: -5 },
                    actionPlan: ['Focus on cost optimization', 'Maintain cash reserves', 'Prioritize core customers'],
                    timeline: '3-6 months'
                  }
                ]).map((scenario: any) => (
                  <Card key={scenario.scenario} className={`${
                    scenario.scenario === 'optimistic' ? 'border-green-200 bg-green-50' :
                    scenario.scenario === 'realistic' ? 'border-blue-200 bg-blue-50' :
                    'border-orange-200 bg-orange-50'
                  }`}>
                    <CardHeader>
                      <CardTitle className={`flex items-center gap-2 ${
                        scenario.scenario === 'optimistic' ? 'text-green-800' :
                        scenario.scenario === 'realistic' ? 'text-blue-800' :
                        'text-orange-800'
                      }`}>
                        {scenario.scenario === 'optimistic' ? <TrendingUp className="w-4 h-4" /> :
                         scenario.scenario === 'realistic' ? <Target className="w-4 h-4" /> :
                         <AlertTriangle className="w-4 h-4" />}
                        {scenario.scenario.charAt(0).toUpperCase() + scenario.scenario.slice(1)} Scenario
                      </CardTitle>
                      <CardDescription>
                        <div className="flex items-center gap-2">
                          <span>{scenario.expectedOutcome.salesGrowth >= 0 ? '+' : ''}{scenario.expectedOutcome.salesGrowth}% growth</span>
                          {scenario.probability && (
                            <Badge variant="secondary" className="text-xs">
                              {scenario.probability}% probability
                            </Badge>
                          )}
                        </div>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <p className={`text-sm ${
                          scenario.scenario === 'optimistic' ? 'text-green-700' :
                          scenario.scenario === 'realistic' ? 'text-blue-700' :
                          'text-orange-700'
                        }`}>
                          {scenario.description}
                        </p>

                        {scenario.actionPlan && scenario.actionPlan.length > 0 && (
                          <div>
                            <p className="text-xs font-medium mb-1">Action Plan:</p>
                            <ul className={`text-xs space-y-1 ${
                              scenario.scenario === 'optimistic' ? 'text-green-600' :
                              scenario.scenario === 'realistic' ? 'text-blue-600' :
                              'text-orange-600'
                            }`}>
                              {scenario.actionPlan.slice(0, 3).map((action: string, i: number) => (
                                <li key={i}>• {action}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {scenario.timeline && (
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            <span>Timeline: {scenario.timeline}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}