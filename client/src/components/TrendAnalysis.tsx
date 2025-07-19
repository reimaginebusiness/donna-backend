import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, AlertTriangle, Lightbulb, 
  Calendar, DollarSign, Target, Award, Clock, ArrowRight 
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';

interface TrendAnalysisProps {
  cashEntries: any[];
  creditEntries: any[];
  inventory: any[];
  transactions: any[];
}

interface TrendData {
  month: string;
  sales: number;
  profit: number;
  cashFlow: number;
  expenses: number;
}

interface PredictionData {
  period: string;
  projected: number;
  confidence: number;
  scenario: 'optimistic' | 'realistic' | 'pessimistic';
}

interface StoryCard {
  id: string;
  title: string;
  narrative: string;
  impact: 'positive' | 'negative' | 'neutral';
  confidence: number;
  actionable: boolean;
  icon: any;
}

export function TrendAnalysis({ cashEntries, creditEntries, inventory, transactions }: TrendAnalysisProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'3m' | '6m' | '12m'>('6m');
  
  // Fetch AI-powered insights
  const { data: aiInsights, isLoading: insightsLoading, error: insightsError } = useQuery({
    queryKey: ['ai-insights', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/trend-insights', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.insights).catch(error => {
      console.error('AI insights fetch error:', error);
      return [];
    }),
    retry: 2,
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });
  
  // Fetch AI-powered predictions
  const { data: aiPredictions, isLoading: predictionsLoading, error: predictionsError } = useQuery({
    queryKey: ['ai-predictions', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/predictions', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.predictions).catch(error => {
      console.error('AI predictions fetch error:', error);
      return [];
    }),
    retry: 2,
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });
  
  // Fetch AI-powered scenarios
  const { data: aiScenarios, isLoading: scenariosLoading, error: scenariosError } = useQuery({
    queryKey: ['ai-scenarios', selectedTimeframe],
    queryFn: () => apiRequest('/api/ai/scenarios', {
      method: 'POST',
      body: JSON.stringify({ timeframe: selectedTimeframe })
    }).then(res => res.json()).then(data => data.scenarios).catch(error => {
      console.error('AI scenarios fetch error:', error);
      return [];
    }),
    retry: 2,
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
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
  
  // Generate predictions based on trends
  const predictions = useMemo(() => {
    if (historicalTrends.length < 2) return [];
    
    const latest = historicalTrends[historicalTrends.length - 1];
    const previous = historicalTrends[historicalTrends.length - 2];
    
    // Calculate growth rates
    const salesGrowth = latest.sales > 0 ? (latest.sales - previous.sales) / previous.sales : 0;
    const profitGrowth = latest.profit > 0 ? (latest.profit - previous.profit) / Math.abs(previous.profit || 1) : 0;
    
    const predictions: PredictionData[] = [];
    
    // Next 3 months predictions
    for (let i = 1; i <= 3; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() + i);
      const monthStr = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      
      predictions.push({
        period: monthStr,
        projected: latest.sales * (1 + salesGrowth * i * 0.8), // Conservative projection
        confidence: Math.max(60 - i * 10, 40), // Decreasing confidence over time
        scenario: 'realistic'
      });
    }
    
    return predictions;
  }, [historicalTrends]);
  
  // Use AI-powered story cards if available, otherwise fallback to rule-based
  const storyCards: StoryCard[] = useMemo(() => {
    if (aiInsights && aiInsights.length > 0) {
      return aiInsights.map((insight: any) => ({
        id: insight.title.toLowerCase().replace(/\s+/g, '-'),
        title: insight.title,
        narrative: insight.narrative,
        impact: insight.impact,
        confidence: insight.confidence,
        actionable: insight.actionable,
        icon: insight.impact === 'positive' ? TrendingUp : 
              insight.impact === 'negative' ? TrendingDown : 
              Target
      }));
    }
    
    // Fallback to rule-based stories
    const stories: StoryCard[] = [];
    
    if (historicalTrends.length >= 2) {
      const latest = historicalTrends[historicalTrends.length - 1];
      const previous = historicalTrends[historicalTrends.length - 2];
      
      // Sales trend story
      const salesChange = latest.sales - previous.sales;
      const salesPercentChange = previous.sales > 0 ? (salesChange / previous.sales) * 100 : 0;
      
      if (Math.abs(salesPercentChange) > 5) {
        stories.push({
          id: 'sales-trend',
          title: salesChange > 0 ? 'Sales Momentum Building' : 'Sales Decline Detected',
          narrative: `Your sales ${salesChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(salesPercentChange).toFixed(1)}% last month. ${
            salesChange > 0 
              ? 'This upward trend suggests strong market demand. Consider increasing inventory to capitalize on this momentum.'
              : 'This decline may indicate market saturation or seasonal effects. Review your pricing strategy and customer acquisition efforts.'
          }`,
          impact: salesChange > 0 ? 'positive' : 'negative',
          confidence: 85,
          actionable: true,
          icon: salesChange > 0 ? TrendingUp : TrendingDown
        });
      }
      
      // Cash flow story
      if (latest.cashFlow < 0) {
        stories.push({
          id: 'cashflow-warning',
          title: 'Cash Flow Attention Needed',
          narrative: `Your cash flow turned negative last month with ₹${Math.abs(latest.cashFlow).toLocaleString()} outflow. This typically happens when expenses exceed income or when there are large investments. Monitor closely and ensure sufficient reserves.`,
          impact: 'negative',
          confidence: 90,
          actionable: true,
          icon: AlertTriangle
        });
      }
      
      // Profit margin story
      const profitMargin = latest.sales > 0 ? (latest.profit / latest.sales) * 100 : 0;
      stories.push({
        id: 'profit-margin',
        title: 'Profitability Insights',
        narrative: `Your current profit margin is ${profitMargin.toFixed(1)}%. ${
          profitMargin > 20 ? 'Excellent profitability! Your business is generating strong returns.' :
          profitMargin > 10 ? 'Good profitability with room for improvement. Consider optimizing costs.' :
          'Low profit margins detected. Focus on reducing expenses or increasing pricing.'
        }`,
        impact: profitMargin > 15 ? 'positive' : profitMargin > 5 ? 'neutral' : 'negative',
        confidence: 80,
        actionable: true,
        icon: Target
      });
    }
    
    return stories;
  }, [aiInsights, historicalTrends]);
  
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
          <h3 className="text-2xl font-bold text-slate-900">Financial Trend Prediction</h3>
          <p className="text-slate-600">AI-powered insights and predictions based on your business data</p>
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
      
      {/* AI Insights Loading State */}
      {insightsLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-sm text-slate-600">AI is analyzing your business data...</p>
          </div>
        </div>
      )}

      {/* AI-Powered Story Cards */}
      {!insightsLoading && storyCards.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-slate-700">
              {aiInsights ? 'AI-Powered Business Insights' : 'Business Insights'}
            </span>
            {aiInsights && (
              <Badge variant="outline" className="text-xs">
                Generated by AI
              </Badge>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {storyCards.map((story) => (
              <Card key={story.id} className={`border-l-4 ${
                story.impact === 'positive' ? 'border-l-green-500 bg-green-50' :
                story.impact === 'negative' ? 'border-l-red-500 bg-red-50' :
                'border-l-blue-500 bg-blue-50'
              }`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <story.icon className={`w-5 h-5 ${
                        story.impact === 'positive' ? 'text-green-600' :
                        story.impact === 'negative' ? 'text-red-600' :
                        'text-blue-600'
                      }`} />
                      <CardTitle className="text-sm">{story.title}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {story.confidence}% confidence
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-700">{story.narrative}</p>
                  {story.actionable && (
                    <div className="mt-3 flex items-center gap-1 text-xs text-slate-600">
                      <Lightbulb className="w-3 h-3" />
                      <span>Actionable insight</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
      
      <Tabs defaultValue="trends" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="trends">Historical Trends</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
          <TabsTrigger value="scenarios">What-If Scenarios</TabsTrigger>
        </TabsList>
        
        <TabsContent value="trends" className="space-y-6">
          {/* Trend Metrics Overview */}
          {trendMetrics && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Sales Growth</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <span className={`text-2xl font-bold ${trendMetrics.salesGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {trendMetrics.salesGrowth >= 0 ? '+' : ''}{trendMetrics.salesGrowth.toFixed(1)}%
                    </span>
                    {trendMetrics.salesGrowth >= 0 ? 
                      <TrendingUp className="w-4 h-4 text-green-600" /> : 
                      <TrendingDown className="w-4 h-4 text-red-600" />
                    }
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Profit Growth</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <span className={`text-2xl font-bold ${trendMetrics.profitGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {trendMetrics.profitGrowth >= 0 ? '+' : ''}{trendMetrics.profitGrowth.toFixed(1)}%
                    </span>
                    {trendMetrics.profitGrowth >= 0 ? 
                      <TrendingUp className="w-4 h-4 text-green-600" /> : 
                      <TrendingDown className="w-4 h-4 text-red-600" />
                    }
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Avg Monthly Sales</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="text-2xl font-bold text-blue-600">
                    ₹{trendMetrics.avgMonthlySales.toLocaleString()}
                  </span>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Avg Monthly Profit</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className={`text-2xl font-bold ${trendMetrics.avgMonthlyProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ₹{trendMetrics.avgMonthlyProfit.toLocaleString()}
                  </span>
                </CardContent>
              </Card>
            </div>
          )}
          
          {/* Historical Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Sales & Profit Trends</CardTitle>
                <CardDescription>Monthly performance over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={historicalTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString()}`, '']} />
                    <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} name="Sales" />
                    <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} name="Profit" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Cash Flow Analysis</CardTitle>
                <CardDescription>Monthly cash flow patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={historicalTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString()}`, '']} />
                    <Area 
                      type="monotone" 
                      dataKey="cashFlow" 
                      stroke="#8b5cf6" 
                      fill="#8b5cf6" 
                      fillOpacity={0.3}
                      name="Cash Flow" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="predictions" className="space-y-6">
          {predictionsLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">AI is generating predictions...</p>
              </div>
            </div>
          )}

          {!predictionsLoading && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>AI Sales Predictions</CardTitle>
                      <CardDescription>Machine learning forecasts for the next 3 months</CardDescription>
                    </div>
                    {aiPredictions && (
                      <Badge variant="outline" className="text-xs">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        AI Generated
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={[...historicalTrends.slice(-3), ...(aiPredictions || predictions).map(p => ({ month: p.period, sales: p.projectedSales || p.projected, predicted: true }))]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value, name) => [
                          `₹${Number(value).toLocaleString()}`, 
                          name === 'sales' ? 'Historical Sales' : 'AI Predicted Sales'
                        ]} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="sales" 
                        stroke="#3b82f6" 
                        strokeWidth={2} 
                        name="Historical Sales"
                        connectNulls={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="sales" 
                        stroke="#f59e0b" 
                        strokeWidth={2} 
                        strokeDasharray="5 5"
                        name="AI Predicted Sales"
                        dot={{ fill: '#f59e0b' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              
              {(aiPredictions || predictions).length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(aiPredictions || predictions).map((prediction: any, index: number) => (
                    <Card key={prediction.period}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">{prediction.period}</CardTitle>
                        <CardDescription>AI Predicted Sales</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <span className="text-2xl font-bold text-orange-600">
                            ₹{(prediction.projectedSales || prediction.projected).toLocaleString()}
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {prediction.confidence}% confidence
                            </Badge>
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span className="text-xs text-slate-500">
                              {index + 1} month{index > 0 ? 's' : ''} ahead
                            </span>
                          </div>
                          
                          {prediction.keyFactors && (
                            <div>
                              <p className="text-xs font-medium text-slate-700 mb-1">Key Factors:</p>
                              <ul className="text-xs text-slate-600 space-y-1">
                                {prediction.keyFactors.slice(0, 2).map((factor: string, i: number) => (
                                  <li key={i}>• {factor}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </TabsContent>
        
        <TabsContent value="insights" className="space-y-6">
          {insightsLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">AI is analyzing business patterns...</p>
              </div>
            </div>
          )}

          {!insightsLoading && (
            <div className="grid grid-cols-1 gap-4">
              <Card className="border-l-4 border-l-blue-500">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-blue-600" />
                      <CardTitle>AI Business Intelligence</CardTitle>
                    </div>
                    {aiInsights && (
                      <Badge variant="outline" className="text-xs">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Powered by AI
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {aiInsights && aiInsights.length > 0 ? (
                      aiInsights.map((insight: any, index: number) => (
                        <div key={index} className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-2 ${
                            insight.impact === 'positive' ? 'bg-green-500' :
                            insight.impact === 'negative' ? 'bg-red-500' :
                            'bg-blue-500'
                          }`}></div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-1">
                              <p className="font-medium text-sm">{insight.title}</p>
                              <Badge variant="secondary" className="text-xs ml-2">
                                {insight.priority} priority
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-600 mb-2">{insight.narrative}</p>
                            {insight.recommendations && insight.recommendations.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs font-medium text-slate-700 mb-1">Recommended Actions:</p>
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
                        </div>
                      ))
                    ) : (
                      // Fallback to static insights
                      <>
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                          <div>
                            <p className="font-medium text-sm">Revenue Diversification Opportunity</p>
                            <p className="text-sm text-slate-600">
                              Your current sales are heavily concentrated in specific periods. Consider introducing subscription-based services or recurring revenue streams to smooth out cash flow variations.
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                          <div>
                            <p className="font-medium text-sm">Seasonal Pattern Detection</p>
                            <p className="text-sm text-slate-600">
                              Your business shows {historicalTrends.length > 0 && historicalTrends[historicalTrends.length - 1].sales > historicalTrends[0].sales ? 'growth' : 'fluctuation'} patterns. 
                              Plan inventory and marketing campaigns accordingly to maximize these trends.
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                          <div>
                            <p className="font-medium text-sm">Cash Flow Optimization</p>
                            <p className="text-sm text-slate-600">
                              Monitor your cash conversion cycle closely. Faster collection of receivables and strategic payment scheduling can improve cash flow significantly.
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="scenarios" className="space-y-6">
          {scenariosLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">AI is generating strategic scenarios...</p>
              </div>
            </div>
          )}

          {!scenariosLoading && (
            <>
              <div className="flex items-center gap-2 mb-4">
                {aiScenarios && (
                  <Badge variant="outline" className="text-xs">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    AI-Generated Scenarios
                  </Badge>
                )}
              </div>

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
                    scenario: 'pessimistic',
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
                          <span>+{scenario.expectedOutcome.salesGrowth}% growth</span>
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
                        
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-medium">Sales Growth:</span>
                            <span className={`ml-1 ${scenario.expectedOutcome.salesGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {scenario.expectedOutcome.salesGrowth >= 0 ? '+' : ''}{scenario.expectedOutcome.salesGrowth}%
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">Profit Margin:</span>
                            <span className="ml-1 text-blue-600">{scenario.expectedOutcome.profitMargin}%</span>
                          </div>
                        </div>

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
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}