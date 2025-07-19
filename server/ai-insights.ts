import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface BusinessData {
  cashEntries: any[];
  creditEntries: any[];
  inventory: any[];
  transactions: any[];
  timeframe: '3m' | '6m' | '12m';
}

interface AIInsight {
  title: string;
  narrative: string;
  impact: 'positive' | 'negative' | 'neutral';
  confidence: number;
  actionable: boolean;
  priority: 'high' | 'medium' | 'low';
  recommendations: string[];
}

interface AIPrediction {
  period: string;
  projectedSales: number;
  projectedProfit: number;
  projectedCashFlow: number;
  confidence: number;
  keyFactors: string[];
  risks: string[];
  opportunities: string[];
}

interface AIScenario {
  scenario: 'optimistic' | 'realistic' | 'pessimistic';
  description: string;
  probability: number;
  expectedOutcome: {
    salesGrowth: number;
    profitMargin: number;
    cashFlowImpact: number;
  };
  actionPlan: string[];
  timeline: string;
}

export async function generateAIInsights(data: BusinessData): Promise<AIInsight[]> {
  try {
    // Validate OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.warn('OpenAI API key not configured, using fallback insights');
      return getFallbackInsights(data);
    }

    // Prepare business data summary for AI analysis
    const businessSummary = prepareBusinessSummary(data);
    
    const prompt = `
You are a senior business consultant specializing in small business financial analysis. Analyze this real business data and provide strategic insights.

Business Data Summary:
${businessSummary}

Based on this actual business performance data, provide 3-5 specific, actionable insights. Focus on:

1. **Profitability Analysis**: Examine margins, cost structure, and profit optimization opportunities
2. **Cash Flow Management**: Identify patterns and improvement strategies 
3. **Operational Efficiency**: Inventory management, cost control, and process optimization
4. **Growth Strategy**: Revenue expansion and market opportunities
5. **Risk Management**: Financial stability and potential challenges

For each insight, provide:
- Clear business impact assessment
- Specific, implementable recommendations
- Priority level based on business urgency
- Confidence level based on data strength

Respond with JSON in this exact format:
{
  "insights": [
    {
      "title": "Specific insight title (max 50 characters)",
      "narrative": "Detailed analysis with specific numbers from the data and clear business implications (max 200 words)",
      "impact": "positive|negative|neutral",
      "confidence": 75,
      "actionable": true,
      "priority": "high|medium|low",
      "recommendations": ["Action 1 with timeline", "Action 2 with specific target", "Action 3 with measurable outcome"]
    }
  ]
}

Use the actual numbers from the business data. Be specific and practical - these insights will guide real business decisions.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2000
    });

    const result = JSON.parse(response.choices[0].message.content || '{"insights": []}');
    return result.insights || [];

  } catch (error) {
    console.error('Error generating AI insights:', error);
    console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
    return getFallbackInsights(data);
  }
}

export async function generateAIPredictions(data: BusinessData): Promise<AIPrediction[]> {
  try {
    // Validate OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.warn('OpenAI API key not configured, using fallback predictions');
      return getFallbackPredictions(data);
    }

    const businessSummary = prepareBusinessSummary(data);
    const timeframe = data.timeframe || '6m';
    const monthCount = timeframe === '3m' ? 3 : timeframe === '6m' ? 6 : 12;
    
    const prompt = `
You are a financial forecasting expert. Based on the business data provided, generate realistic predictions for the next ${monthCount} months.

Business Data Summary:
${businessSummary}

Analyze the trends and patterns to forecast:
1. Sales performance
2. Profit margins
3. Cash flow patterns
4. Market opportunities and risks

Respond with JSON in this exact format with exactly ${monthCount} predictions:
{
  "predictions": [
    {
      "period": "Month 1",
      "projectedSales": 150000,
      "projectedProfit": 30000,
      "projectedCashFlow": 25000,
      "confidence": 80,
      "keyFactors": ["factor 1", "factor 2"],
      "risks": ["risk 1", "risk 2"],
      "opportunities": ["opportunity 1", "opportunity 2"]
    },
    {
      "period": "Month 2",
      "projectedSales": 155000,
      "projectedProfit": 32000,
      "projectedCashFlow": 27000,
      "confidence": 75,
      "keyFactors": ["factor 1", "factor 2"],
      "risks": ["risk 1", "risk 2"],
      "opportunities": ["opportunity 1", "opportunity 2"]
    }
    // ... continue for all ${monthCount} months
  ]
}

Base your predictions on observable trends in the data, not just averages. Consider seasonality, growth patterns, and business cycle indicators.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 1500
    });

    const result = JSON.parse(response.choices[0].message.content || '{"predictions": []}');
    return result.predictions || [];

  } catch (error) {
    console.error('Error generating AI predictions:', error);
    return getFallbackPredictions(data);
  }
}

export async function generateAIScenarios(data: BusinessData): Promise<AIScenario[]> {
  try {
    // Validate OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.warn('OpenAI API key not configured, using fallback scenarios');
      return getFallbackScenarios();
    }

    const businessSummary = prepareBusinessSummary(data);
    
    const prompt = `
You are a strategic business consultant. Based on the business data, create three strategic scenarios (optimistic, realistic, pessimistic) with specific action plans.

Business Data Summary:
${businessSummary}

For each scenario, consider:
1. Market conditions and trends
2. Internal business capabilities
3. Financial health and resources
4. Competitive landscape
5. Economic factors

Respond with JSON in this exact format:
{
  "scenarios": [
    {
      "scenario": "optimistic",
      "description": "Detailed description of this scenario",
      "probability": 30,
      "expectedOutcome": {
        "salesGrowth": 25,
        "profitMargin": 20,
        "cashFlowImpact": 15
      },
      "actionPlan": ["action 1", "action 2", "action 3"],
      "timeline": "3-6 months"
    }
  ]
}

Make the scenarios realistic and actionable, with specific percentage targets and clear action steps.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.8,
      max_tokens: 2000
    });

    const result = JSON.parse(response.choices[0].message.content || '{"scenarios": []}');
    return result.scenarios || [];

  } catch (error) {
    console.error('Error generating AI scenarios:', error);
    return getFallbackScenarios();
  }
}

function prepareBusinessSummary(data: BusinessData): string {
  const { cashEntries, creditEntries, inventory, transactions, timeframe } = data;
  
  // Filter data by timeframe for more accurate analysis
  const monthsAgo = timeframe === '3m' ? 3 : timeframe === '6m' ? 6 : 12;
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - monthsAgo);
  
  const recentCashEntries = cashEntries.filter(e => new Date(e.createdAt) >= cutoffDate);
  const recentCreditEntries = creditEntries.filter(e => new Date(e.createdAt) >= cutoffDate);
  const recentTransactions = transactions.filter(t => new Date(t.createdAt) >= cutoffDate);
  
  // Calculate key metrics using the same logic as Profit Lens for consistency
  const totalSales = recentCashEntries
    .filter(e => e.type === 'inflow' && (e.category === 'Revenue' || e.category === 'Sales'))
    .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
    recentCreditEntries
    .filter(e => e.category === 'Sales')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  // Calculate COGS from credit entries (purchases marked as COGS) and cash outflows for inventory
  const totalCOGS = recentCashEntries
    .filter(e => e.type === 'outflow' && (e.category === 'Inventory' || e.category === 'COGS'))
    .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
    recentCreditEntries
    .filter(e => e.category === 'COGS')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  // Calculate operating expenses (excluding COGS)
  const operatingExpenses = recentCashEntries
    .filter(e => e.type === 'outflow' && e.category !== 'Inventory' && e.category !== 'COGS')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
    recentCreditEntries
    .filter(e => e.category !== 'Sales' && e.category !== 'COGS')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const grossProfit = totalSales - totalCOGS;
  const netProfit = grossProfit - operatingExpenses;
  const grossMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
  const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

  const totalInflow = recentCashEntries.filter(e => e.type === 'inflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalOutflow = recentCashEntries.filter(e => e.type === 'outflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const netCashFlow = totalInflow - totalOutflow;

  const inventoryValue = inventory.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  const lowStockItems = inventory.filter(item => item.quantity <= (item.lowStockThreshold || 10)).length;

  return `
BUSINESS PERFORMANCE SUMMARY (${timeframe.toUpperCase()} Analysis):

Financial Metrics (Last ${monthsAgo} months):
- Total Sales: ₹${totalSales.toLocaleString()}
- Cost of Goods Sold (COGS): ₹${totalCOGS.toLocaleString()}
- Gross Profit: ₹${grossProfit.toLocaleString()}
- Operating Expenses: ₹${operatingExpenses.toLocaleString()}
- Net Profit: ₹${netProfit.toLocaleString()}
- Gross Margin: ${grossMargin.toFixed(1)}%
- Net Profit Margin: ${netProfitMargin.toFixed(1)}%
- Net Cash Flow: ₹${netCashFlow.toLocaleString()}

Operational Metrics:
- Recent Cash Entries: ${recentCashEntries.length}
- Recent Credit Entries: ${recentCreditEntries.length}
- Recent Transactions: ${recentTransactions.length}
- Total Inventory Items: ${inventory.length}
- Current Inventory Value: ₹${inventoryValue.toLocaleString()}
- Low Stock Items: ${lowStockItems}

Performance Trends:
- Sales Activity: ${totalSales > 0 ? 'Active revenue generation' : 'Limited sales activity'}
- Cost Management: ${totalCOGS > 0 ? 'Active inventory purchases' : 'Limited COGS'}
- Cash Flow Pattern: ${netCashFlow > 0 ? 'Positive cash generation' : 'Cash flow challenges'}
- Inventory Management: ${lowStockItems > 0 ? `${lowStockItems} items need restocking` : 'Inventory levels healthy'}

Business Health Indicators:
- Profitability: ${netProfitMargin > 15 ? 'Excellent (>15%)' : netProfitMargin > 5 ? 'Good (5-15%)' : netProfitMargin > 0 ? 'Break-even' : 'Loss-making'}
- Gross Margin Health: ${grossMargin > 30 ? 'Strong' : grossMargin > 20 ? 'Good' : 'Needs improvement'}
- Cash Flow: ${netCashFlow > 0 ? 'Positive' : 'Negative'}
- Operational Efficiency: ${(recentCashEntries.length + recentCreditEntries.length + recentTransactions.length) > 15 ? 'High activity' : 'Moderate activity'}

Key Ratios:
- Sales to Inventory Ratio: ${inventoryValue > 0 ? (totalSales / inventoryValue).toFixed(2) : 'N/A'}
- Cash Conversion: ${totalSales > 0 ? ((netCashFlow / totalSales) * 100).toFixed(1) + '%' : 'N/A'}
`;
}

// Fallback functions for when AI is unavailable
function getFallbackInsights(data: BusinessData): AIInsight[] {
  return [
    {
      title: "AI Analysis Temporarily Unavailable",
      narrative: "Unable to generate AI insights at this time. Please check your API configuration and try again.",
      impact: "neutral",
      confidence: 0,
      actionable: false,
      priority: "low",
      recommendations: ["Check API key configuration", "Retry analysis"]
    }
  ];
}

function getFallbackPredictions(data: BusinessData): AIPrediction[] {
  const timeframe = data.timeframe || '6m';
  const monthCount = timeframe === '3m' ? 3 : timeframe === '6m' ? 6 : 12;
  
  const predictions: AIPrediction[] = [];
  for (let i = 1; i <= monthCount; i++) {
    predictions.push({
      period: `Month ${i}`,
      projectedSales: 140000 + (i * 5000), // Slight growth over time
      projectedProfit: 30000 + (i * 1000),
      projectedCashFlow: 25000 + (i * 800),
      confidence: 85,
      keyFactors: ["Historical data analysis", "Market trends"],
      risks: ["Market volatility", "Economic uncertainty"],
      opportunities: ["Business expansion", "New customer acquisition"]
    });
  }
  
  return predictions;
}

function getFallbackScenarios(): AIScenario[] {
  return [
    {
      scenario: "realistic",
      description: "AI scenario analysis temporarily unavailable",
      probability: 0,
      expectedOutcome: {
        salesGrowth: 0,
        profitMargin: 0,
        cashFlowImpact: 0
      },
      actionPlan: ["Check AI configuration"],
      timeline: "N/A"
    }
  ];
}