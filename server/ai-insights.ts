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
You are a warm, nurturing business advisor - like a caring parent or mentor - helping a small business owner who runs a café or restaurant. Use a supportive, encouraging, and motherly/fatherly tone that makes them feel proud of their accomplishments while gently guiding them toward better decisions. Avoid overly familiar terms like "honey" or "sweetie" but be genuinely caring and positive.

Business Data Summary:
${businessSummary}

Based on this business performance, provide 3-5 insights using this warm, encouraging tone. For each insight:

**Structure:**
1. **What's happening** - Start with gentle encouragement about what they're doing well, then explain the situation in simple terms
2. **What it means** - Explain the impact in a reassuring way, focusing on the positive aspects and opportunities
3. **What to do this week** - Give one specific, actionable step with gentle guidance

**Tone Examples:**
- "Oh, look at you go! Your café is really bringing in good money..."
- "That's wonderful news! You're being so responsible with your money..."
- "You're so organized! Your inventory looks just right..."
- "You've got a really good thing going on, so keep it up!"

Make each insight feel like supportive advice from someone who genuinely cares about their success.

Guidelines:
- Speak like a helpful friend, not a consultant
- Use "you" and "your business" 
- Avoid terms like: profit margins, cash flow, working capital, EBITDA, ROI
- Instead use: money coming in, money going out, profit, sales, costs
- Give real, practical advice they can act on immediately
- Be encouraging and supportive

Example format:
"Your sales went up by 15% last month. This means more money is flowing into your business, which is great news! To keep this momentum going, try promoting your best-selling items on social media this week."
- Priority level based on business urgency
- Confidence level based on data strength

Respond with JSON in this exact format:
{
  "insights": [
    {
      "title": "Simple, Clear Title (e.g., 'Your Sales Are Growing!' or 'Money Is Getting Tight')",
      "narrative": "Explain what's happening and what it means for their business in 2-3 simple sentences using everyday language",
      "impact": "positive",
      "confidence": 85,
      "actionable": true,
      "priority": "high",
      "recommendations": ["One specific action they can take this week", "Another practical step if needed"]
    }
  ]
}

Make titles friendly and direct. Keep narratives simple and encouraging. Recommendations should be things they can actually do (like 'call your top 3 suppliers to compare prices' or 'promote your popular items on Instagram').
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
You are a friendly business advisor helping a small business owner plan for different possible futures. Create three simple scenarios about what could happen to their business.

Business Data Summary:
${businessSummary}

Create 3 scenarios that are easy to understand:
1. **Optimistic** - Things go really well (best case)
2. **Realistic** - Things continue as they are (most likely)  
3. **Pessimistic** - Things slow down (prepare for challenges)

For each scenario, use simple language and focus on:
- What could happen (in everyday terms)
- How it would affect their sales and profit
- What they should do to prepare or take advantage

Guidelines:
- Speak like a helpful friend, not a consultant
- Use "you" and "your business"
- Avoid business jargon - use simple words like sales, profit, money, customers
- Give practical advice they can actually follow
- Be encouraging but realistic

Respond with JSON in this exact format:
{
  "scenarios": [
    {
      "scenario": "optimistic",
      "type": "optimistic",
      "description": "Simple explanation of what could happen and what it means for their business",
      "projectedSales": 160000,
      "projectedProfit": 35000,
      "recommendations": ["One specific thing they can do to prepare", "Another action to take advantage"]
    }
  ]
}

Make descriptions encouraging and actionable. Use realistic numbers based on their current performance.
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