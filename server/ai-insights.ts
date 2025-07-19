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
    // Prepare business data summary for AI analysis
    const businessSummary = prepareBusinessSummary(data);
    
    const prompt = `
You are a senior business analyst with expertise in financial analysis and strategic planning. Analyze the following business data and provide actionable insights.

Business Data Summary:
${businessSummary}

Please analyze this data and provide 3-5 key business insights. For each insight, consider:
1. Current performance trends
2. Cash flow patterns
3. Profitability indicators
4. Operational efficiency
5. Growth opportunities and risks

Respond with JSON in this exact format:
{
  "insights": [
    {
      "title": "Brief insight title",
      "narrative": "Detailed explanation of the insight with context and implications",
      "impact": "positive|negative|neutral",
      "confidence": 85,
      "actionable": true,
      "priority": "high|medium|low",
      "recommendations": ["specific action 1", "specific action 2", "specific action 3"]
    }
  ]
}

Focus on providing practical, actionable insights that a business owner can implement immediately.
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
    return getFallbackInsights(data);
  }
}

export async function generateAIPredictions(data: BusinessData): Promise<AIPrediction[]> {
  try {
    const businessSummary = prepareBusinessSummary(data);
    
    const prompt = `
You are a financial forecasting expert. Based on the business data provided, generate realistic predictions for the next 3 months.

Business Data Summary:
${businessSummary}

Analyze the trends and patterns to forecast:
1. Sales performance
2. Profit margins
3. Cash flow patterns
4. Market opportunities and risks

Respond with JSON in this exact format:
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
    }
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
  
  // Calculate key metrics
  const totalSales = cashEntries
    .filter(e => e.type === 'inflow' && (e.category === 'Revenue' || e.category === 'Sales'))
    .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
    creditEntries
    .filter(e => e.category === 'Sales')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalExpenses = cashEntries
    .filter(e => e.type === 'outflow')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0) +
    creditEntries
    .filter(e => e.category !== 'Sales')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const netProfit = totalSales - totalExpenses;
  const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

  const totalInflow = cashEntries.filter(e => e.type === 'inflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalOutflow = cashEntries.filter(e => e.type === 'outflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const netCashFlow = totalInflow - totalOutflow;

  const inventoryValue = inventory.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  const totalTransactions = transactions.length;

  return `
BUSINESS PERFORMANCE SUMMARY (${timeframe.toUpperCase()} Analysis):

Financial Metrics:
- Total Sales: ₹${totalSales.toLocaleString()}
- Total Expenses: ₹${totalExpenses.toLocaleString()}
- Net Profit: ₹${netProfit.toLocaleString()}
- Profit Margin: ${profitMargin.toFixed(1)}%
- Net Cash Flow: ₹${netCashFlow.toLocaleString()}

Operational Metrics:
- Total Cash Entries: ${cashEntries.length}
- Total Credit Entries: ${creditEntries.length}
- Inventory Items: ${inventory.length}
- Total Inventory Value: ₹${inventoryValue.toLocaleString()}
- Total Transactions: ${totalTransactions}

Recent Trends:
- Cash Entry Pattern: ${cashEntries.length > 0 ? 'Active' : 'Limited'} transaction volume
- Credit Management: ${creditEntries.length > 0 ? 'Active' : 'Limited'} credit operations
- Inventory Turnover: ${totalTransactions > 0 ? 'Active' : 'Limited'} stock movement

Business Health Indicators:
- Profitability: ${profitMargin > 15 ? 'Strong' : profitMargin > 5 ? 'Moderate' : 'Needs Improvement'}
- Cash Flow: ${netCashFlow > 0 ? 'Positive' : 'Negative'}
- Operational Activity: ${(cashEntries.length + creditEntries.length + totalTransactions) > 10 ? 'High' : 'Moderate'}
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
  return [
    {
      period: "Next Month",
      projectedSales: 0,
      projectedProfit: 0,
      projectedCashFlow: 0,
      confidence: 0,
      keyFactors: ["AI prediction unavailable"],
      risks: ["Unable to assess risks"],
      opportunities: ["Unable to identify opportunities"]
    }
  ];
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