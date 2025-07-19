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
  DollarSign,
  Package,
  Coins,
  Wallet,
  CheckCircle,
  ArrowUp,
  ArrowDown,
  Trophy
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
    
    // Find record highs
    const recordSales = Math.max(...historicalTrends.map(t => t.sales));
    const recordProfit = Math.max(...historicalTrends.map(t => t.profit));
    const isRecordSalesMonth = latest.sales === recordSales;
    const isRecordProfitMonth = latest.profit === recordProfit;
    
    return {
      salesGrowth,
      profitGrowth,
      avgMonthlySales: historicalTrends.reduce((sum, t) => sum + t.sales, 0) / historicalTrends.length,
      avgMonthlyProfit: historicalTrends.reduce((sum, t) => sum + t.profit, 0) / historicalTrends.length,
      recordSales,
      recordProfit,
      isRecordSalesMonth,
      isRecordProfitMonth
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
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Avg Monthly Sales</p>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-blue-600">
                    ₹{trendMetrics?.avgMonthlySales?.toLocaleString() || '0'}
                  </span>
                  {trendMetrics?.isRecordSalesMonth && (
                    <Trophy className="w-5 h-5 text-yellow-500" />
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Avg Monthly Profit</p>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-green-600">
                    ₹{trendMetrics?.avgMonthlyProfit?.toLocaleString() || '0'}
                  </span>
                  {trendMetrics?.isRecordProfitMonth && (
                    <Trophy className="w-5 h-5 text-yellow-500" />
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Sales Growth</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xl font-bold ${
                    trendMetrics?.salesGrowth && trendMetrics.salesGrowth > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {trendMetrics?.salesGrowth ? `${trendMetrics.salesGrowth > 0 ? '+' : ''}${trendMetrics.salesGrowth.toFixed(1)}%` : '+0.0%'}
                  </span>
                  {trendMetrics?.salesGrowth && trendMetrics.salesGrowth > 0 ? (
                    <ArrowUp className="w-4 h-4 text-green-600" />
                  ) : (
                    <ArrowDown className="w-4 h-4 text-red-600" />
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">Profit Growth</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xl font-bold ${
                    trendMetrics?.profitGrowth && trendMetrics.profitGrowth > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {trendMetrics?.profitGrowth ? `${trendMetrics.profitGrowth > 0 ? '+' : ''}${trendMetrics.profitGrowth.toFixed(1)}%` : '+0.0%'}
                  </span>
                  {trendMetrics?.profitGrowth && trendMetrics.profitGrowth > 0 ? (
                    <ArrowUp className="w-4 h-4 text-green-600" />
                  ) : (
                    <ArrowDown className="w-4 h-4 text-red-600" />
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Dual Sales & Profit Chart */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">How Your Business Has Been Performing</h4>
              {(trendMetrics?.isRecordSalesMonth || trendMetrics?.isRecordProfitMonth) && (
                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                  🎯 Record High This Month!
                </Badge>
              )}
            </div>
            <div className="h-80">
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
                    formatter={(value: any, name: string) => {
                      const val = parseFloat(value);
                      if (name === 'Sales' || name === 'Profit') {
                        return [`₹${val.toLocaleString()}`, name];
                      }
                      return [`₹${val.toLocaleString()}`, name];
                    }}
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
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-sm text-slate-600 mt-2">
              💡 Hover over the chart to see: "You earned ₹X profit from ₹Y sales this month"
            </p>
          </Card>
        </div>
      )}

      {activeTab === 'predictions' && (
        <div className="space-y-6">
          {predictionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">Predicting future trends...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Debug info */}
              <div className="text-xs text-gray-500 mb-4">
                Debug: aiPredictions = {JSON.stringify(aiPredictions)}
              </div>

              {aiPredictions && aiPredictions.length > 0 ? (
                <>
                  {/* Summary Cards - similar to Historical Trends */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {(() => {
                      const avgSales = aiPredictions.reduce((sum: number, pred: any) => sum + (pred.projectedSales || 0), 0) / aiPredictions.length;
                      const avgProfit = aiPredictions.reduce((sum: number, pred: any) => sum + (pred.projectedProfit || 0), 0) / aiPredictions.length;
                      const lastPrediction = aiPredictions[aiPredictions.length - 1];
                      const firstPrediction = aiPredictions[0];
                      
                      const salesGrowth = ((lastPrediction?.projectedSales - firstPrediction?.projectedSales) / firstPrediction?.projectedSales * 100) || 0;
                      const profitGrowth = ((lastPrediction?.projectedProfit - firstPrediction?.projectedProfit) / firstPrediction?.projectedProfit * 100) || 0;

                      return (
                        <>
                          <Card className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-slate-600 mb-1">Avg Expected Sales</p>
                                <p className="text-2xl font-bold text-blue-600">₹{avgSales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                              </div>
                              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                <Package className="w-5 h-5 text-blue-600" />
                              </div>
                            </div>
                          </Card>

                          <Card className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-slate-600 mb-1">Avg Expected Profit</p>
                                <p className="text-2xl font-bold text-green-600">₹{avgProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                              </div>
                              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                <DollarSign className="w-5 h-5 text-green-600" />
                              </div>
                            </div>
                          </Card>

                          <Card className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-slate-600 mb-1">Sales Growth</p>
                                <p className={`text-2xl font-bold flex items-center gap-1 ${salesGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {salesGrowth >= 0 ? '+' : ''}{salesGrowth.toFixed(1)}%
                                  {salesGrowth >= 0 ? <ArrowUp className="w-5 h-5" /> : <ArrowDown className="w-5 h-5" />}
                                </p>
                              </div>
                            </div>
                          </Card>

                          <Card className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-slate-600 mb-1">Profit Growth</p>
                                <p className={`text-2xl font-bold flex items-center gap-1 ${profitGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {profitGrowth >= 0 ? '+' : ''}{profitGrowth.toFixed(1)}%
                                  {profitGrowth >= 0 ? <ArrowUp className="w-5 h-5" /> : <ArrowDown className="w-5 h-5" />}
                                </p>
                              </div>
                              {profitGrowth > 15 && <Trophy className="w-6 h-6 text-yellow-500" />}
                            </div>
                          </Card>
                        </>
                      );
                    })()}
                  </div>

                  {/* Future Trends Chart - same style as Historical */}
                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-semibold">What's Coming Next - {selectedTimeframe === '3m' ? '3 Month' : selectedTimeframe === '6m' ? '6 Month' : '12 Month'} Forecast</h4>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                        <span>Expected Sales</span>
                        <span className="w-3 h-3 bg-green-500 rounded-full ml-4"></span>
                        <span>Expected Profit</span>
                      </div>
                    </div>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart 
                          data={aiPredictions.map((pred: any, index: number) => ({
                            month: pred.period || `Month ${index + 1}`,
                            projectedSales: pred.projectedSales || 0,
                            projectedProfit: pred.projectedProfit || 0
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                          <XAxis 
                            dataKey="month" 
                            tick={{ fontSize: 11 }}
                            tickMargin={5}
                          />
                          <YAxis 
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                          />
                          <Tooltip 
                            formatter={(value: any, name: string) => [`₹${parseFloat(value).toLocaleString()}`, name]}
                            labelFormatter={(label) => `Predicted for ${label}`}
                            labelStyle={{ color: '#334155' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="projectedSales" 
                            stroke="#3b82f6" 
                            strokeWidth={3}
                            strokeDasharray="8 4"
                            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                            activeDot={{ r: 8, stroke: '#3b82f6', strokeWidth: 2 }}
                            name="Expected Sales"
                          />
                          <Line 
                            type="monotone" 
                            dataKey="projectedProfit" 
                            stroke="#10b981" 
                            strokeWidth={3}
                            strokeDasharray="8 4"
                            dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
                            activeDot={{ r: 8, stroke: '#10b981', strokeWidth: 2 }}
                            name="Expected Profit"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex items-center gap-2 mt-4 text-sm text-slate-600">
                      <Calendar className="w-4 h-4" />
                      <span>Hover over the chart to see: "You're expected to earn ₹X profit from ₹Y sales in [month]"</span>
                    </div>
                  </Card>

                  {/* Month-by-Month Prediction Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {aiPredictions.map((prediction: any, index: number) => (
                      <Card key={index} className="p-4 border-l-4 border-blue-500">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="font-semibold text-lg">{prediction.period || `Month ${index + 1}`}</h5>
                            <div className="flex items-center gap-1">
                              <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                                {prediction.confidence || 85}% sure
                              </span>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4 text-blue-600" />
                              <span className="text-sm font-medium">Sales:</span>
                              <span className="text-blue-600 font-semibold">₹{(prediction.projectedSales || 0).toLocaleString()}</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-medium">Profit:</span>
                              <span className="text-green-600 font-semibold">₹{(prediction.projectedProfit || 0).toLocaleString()}</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <Wallet className="w-4 h-4 text-purple-600" />
                              <span className="text-sm font-medium">Cash Flow:</span>
                              <span className="text-purple-600 font-semibold">₹{(prediction.projectedCashFlow || 0).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-slate-600">No predictions available. Debug: {aiPredictions ? `Found ${JSON.stringify(aiPredictions)}` : 'aiPredictions is null/undefined'}</p>
                </div>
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
                <p className="text-sm text-slate-600">Getting business insights...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h4 className="text-xl font-semibold mb-2">Simple Business Tips</h4>
                <p className="text-slate-600">Advice from your business friend to grow your business</p>
              </div>

              {/* Debug info */}
              <div className="text-xs text-gray-500 mb-4">
                Debug: aiInsights = {JSON.stringify(aiInsights)}
              </div>

              {/* Simplified AI Insights */}
              {aiInsights && aiInsights.length > 0 ? (
                <div className="grid gap-6">
                  {aiInsights.map((insight: any, index: number) => (
                    <Card key={index} className="p-6">
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1">
                            <h5 className="font-semibold text-lg mb-2">
                              {insight.title || 
                               (insight.category === 'expenses' ? 'Cut Down on Extra Spending' :
                                insight.category === 'cash_flow' ? 'Make Cash Last Longer' :
                                insight.category === 'profit' ? 'Keep More Money' :
                                'Grow Your Business')}
                            </h5>
                            <p className="text-slate-700 mb-4">
                              {insight.narrative || insight.description || insight.insight || 'Business insight advice'}
                            </p>
                            
                            {(insight.recommendations || insight.actions) && (insight.recommendations || insight.actions).length > 0 && (
                              <div className="space-y-2">
                                <p className="font-medium text-sm text-slate-600">What you can do:</p>
                                <ul className="space-y-1">
                                  {(insight.recommendations || insight.actions).map((action: string, actionIndex: number) => (
                                    <li key={actionIndex} className="flex items-start gap-2 text-sm">
                                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                                      <span>{action}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-slate-600">No AI insights available. Debug: {aiInsights ? `Found ${JSON.stringify(aiInsights)}` : 'aiInsights is null/undefined'}</p>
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
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">Planning different futures...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h4 className="text-xl font-semibold mb-2">What Could Happen Next</h4>
                <p className="text-slate-600">Three ways your business might grow - be ready for anything!</p>
              </div>

              {/* Debug info */}
              <div className="text-xs text-gray-500 mb-4">
                Debug: aiScenarios = {JSON.stringify(aiScenarios)}
              </div>

              {/* Scenario Comparison Chart */}
              {aiScenarios && aiScenarios.length > 0 ? (
                <>
                  <Card className="p-6">
                    <h4 className="text-lg font-semibold mb-4">Compare Different Futures</h4>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={[
                            {
                              scenario: 'If Things Go Really Well',
                              sales: aiScenarios.find((s: any) => s.type === 'optimistic')?.projectedSales || 0,
                              profit: aiScenarios.find((s: any) => s.type === 'optimistic')?.projectedProfit || 0,
                              color: '#10b981'
                            },
                            {
                              scenario: 'If Things Go As Usual',
                              sales: aiScenarios.find((s: any) => s.type === 'realistic')?.projectedSales || 0,
                              profit: aiScenarios.find((s: any) => s.type === 'realistic')?.projectedProfit || 0,
                              color: '#3b82f6'
                            },
                            {
                              scenario: 'If Business Slows Down',
                              sales: aiScenarios.find((s: any) => s.type === 'pessimistic')?.projectedSales || 0,
                              profit: aiScenarios.find((s: any) => s.type === 'pessimistic')?.projectedProfit || 0,
                              color: '#f59e0b'
                            }
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                          <XAxis 
                            dataKey="scenario" 
                            tick={{ fontSize: 11 }}
                            interval={0}
                          />
                          <YAxis 
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                          />
                          <Tooltip 
                            formatter={(value: any, name: string) => [`₹${parseFloat(value).toLocaleString()}`, name]}
                          />
                          <Bar dataKey="sales" fill="#3b82f6" name="Sales" />
                          <Bar dataKey="profit" fill="#10b981" name="Profit" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  {/* Scenario Cards */}
                  <div className="grid gap-6">
                    {aiScenarios.map((scenario: any, index: number) => (
                      <Card key={index} className={`p-6 border-l-4 ${
                        scenario.type === 'optimistic' ? 'border-green-500 bg-green-50' :
                        scenario.type === 'realistic' ? 'border-blue-500 bg-blue-50' :
                        'border-orange-500 bg-orange-50'
                      }`}>
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              scenario.type === 'optimistic' ? 'bg-green-100' :
                              scenario.type === 'realistic' ? 'bg-blue-100' :
                              'bg-orange-100'
                            }`}>
                              {scenario.type === 'optimistic' ? 
                                <TrendingUp className="w-5 h-5 text-green-600" /> :
                               scenario.type === 'realistic' ? 
                                <Target className="w-5 h-5 text-blue-600" /> :
                                <AlertTriangle className="w-5 h-5 text-orange-600" />
                              }
                            </div>
                            <h5 className="font-semibold text-lg">
                              {scenario.type === 'optimistic' ? 'Optimistic (Things Go Really Well)' :
                               scenario.type === 'realistic' ? 'Realistic (Things Go As Usual)' :
                               'Pessimistic (Business Slows Down)'}
                            </h5>
                          </div>
                          
                          <p className="text-slate-700 leading-relaxed">
                            {scenario.description || 
                             (scenario.type === 'optimistic' ? 
                              "If things go really well – like more customers and strong sales – you could grow by 25%. Consider buying more stock and selling new items." :
                              scenario.type === 'realistic' ?
                              "If things go as usual – steady customers and regular orders – you could grow 10%. Focus on doing your best with what you already sell." :
                              "If business slows down – fewer buyers or higher costs – you might lose 5%. Be ready. Cut costs and focus only on what sells best.")
                            }
                          </p>
                          
                          {scenario.recommendations && scenario.recommendations.length > 0 && (
                            <div className="space-y-2">
                              <p className="font-medium text-sm text-slate-600">Action plan:</p>
                              <ul className="space-y-1">
                                {scenario.recommendations.map((rec: string, recIndex: number) => (
                                  <li key={recIndex} className="flex items-start gap-2 text-sm">
                                    <ArrowRight className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                                    <span>{rec}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-slate-600">No scenarios available. Debug: {aiScenarios ? `Found ${JSON.stringify(aiScenarios)}` : 'aiScenarios is null/undefined'}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
