import OpenAI from "openai";
import { storage } from "./storage";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface GenerativeInsight {
  id: string;
  type: "pattern_discovery" | "predictive_scenario" | "strategic_hypothesis" | "cross_functional_synthesis" | "opportunity_generation";
  title: string;
  narrative: string;
  confidence: number; // 0-1 score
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

export interface BusinessContextSynthesis {
  marketPatterns: string[];
  operationalRhythms: string[];
  customerBehaviors: string[];
  financialTrends: string[];
  riskFactors: string[];
  opportunities: string[];
}

/**
 * Generate pattern discovery insights from business data
 */
export async function generatePatternInsights(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const businessData = await gatherBusinessContext(dateRange);
    
    const prompt = `
You are an advanced AI business analyst with the warm, caring personality of a trusted mentor. 
Analyze this business data and discover hidden patterns that would help a small business owner.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Generate 2-3 pattern discovery insights in this format:
- Use encouraging, motherly/fatherly tone like "Look at what I discovered about your business..."
- Focus on patterns the owner might not notice
- Include specific numbers from their actual data
- Suggest concrete next steps
- Keep insights practical and actionable

Return JSON array with GenerativeInsight objects.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3, // Lower for more consistent insights
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return insights.insights || [];
    
  } catch (error) {
    console.error("Error generating pattern insights:", error);
    return [];
  }
}

/**
 * Generate predictive scenario insights
 */
export async function generatePredictiveScenarios(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const businessData = await gatherBusinessContext(dateRange);
    
    const prompt = `
You are a wise business advisor who cares deeply about helping small business owners succeed.
Based on this business data, create 2-3 predictive scenarios for the next 3 months.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create scenarios with:
- Warm, encouraging tone: "Here's what I see coming for your business..."
- Specific predictions based on current trends
- Three scenarios: optimistic, realistic, conservative
- Concrete preparation steps for each
- Use actual numbers from their business data
- Focus on cash flow, sales, and growth opportunities

Return JSON array with GenerativeInsight objects.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", 
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return insights.insights || [];
    
  } catch (error) {
    console.error("Error generating predictive scenarios:", error);
    return [];
  }
}

/**
 * Generate strategic hypothesis insights
 */
export async function generateStrategicHypotheses(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const businessData = await gatherBusinessContext(dateRange);
    
    const prompt = `
You are a strategic business mentor who helps small business owners think bigger about their potential.
Based on this business data, generate strategic hypotheses they could test.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Generate 2-3 strategic hypotheses:
- Use supportive mentor tone: "I have an idea that could transform your business..."
- Focus on growth opportunities hidden in their data
- Suggest testable hypotheses with clear success metrics
- Include low-risk ways to validate each hypothesis
- Reference specific patterns in their actual business data
- Keep suggestions realistic but ambitious

Return JSON array with GenerativeInsight objects.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.6, // Higher for more creative hypotheses
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return insights.insights || [];
    
  } catch (error) {
    console.error("Error generating strategic hypotheses:", error);
    return [];
  }
}

/**
 * Generate cross-functional synthesis insights
 */
export async function generateCrossFunctionalSynthesis(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const businessData = await gatherBusinessContext(dateRange);
    
    const prompt = `
You are a holistic business advisor who sees connections others miss.
Analyze this business data to find insights that span across different business functions.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create 2-3 cross-functional synthesis insights:
- Use caring advisor tone: "I noticed something interesting when I looked at your whole business..."
- Connect patterns between sales, operations, finance, and inventory
- Show how improvements in one area could benefit others
- Suggest coordinated actions across business functions
- Use specific numbers from their actual business data
- Focus on systemic improvements

Return JSON array with GenerativeInsight objects.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return insights.insights || [];
    
  } catch (error) {
    console.error("Error generating cross-functional synthesis:", error);
    return [];
  }
}

/**
 * Generate opportunity discovery insights
 */
export async function generateOpportunityInsights(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const businessData = await gatherBusinessContext(dateRange);
    
    const prompt = `
You are an opportunity-spotting business mentor who helps owners see untapped potential.
Analyze this business data to identify hidden opportunities for growth and optimization.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Generate 2-3 opportunity insights:
- Use excited mentor tone: "I found some hidden gems in your business data..."
- Identify untapped revenue opportunities
- Spot efficiency improvements that could save time/money
- Suggest new market or customer segments to explore
- Include specific steps to capitalize on each opportunity
- Use actual business metrics to quantify potential
- Keep opportunities practical and achievable

Return JSON array with GenerativeInsight objects.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return insights.insights || [];
    
  } catch (error) {
    console.error("Error generating opportunity insights:", error);
    return [];
  }
}

/**
 * Gather comprehensive business context for AI analysis
 */
async function gatherBusinessContext(dateRange?: { start: Date; end: Date }): Promise<BusinessContextSynthesis> {
  const [items, allTransactions, allCashEntries, allCreditEntries, allBusinessDrivers] = await Promise.all([
    storage.getInventoryItems(),
    storage.getTransactions(), 
    storage.getCashEntries(),
    storage.getCreditEntries(),
    storage.getBusinessDrivers()
  ]);

  // Default to current month if no date range provided
  const startDate = dateRange?.start || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endDate = dateRange?.end || new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

  // Filter data based on date range
  const cashEntries = allCashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const transactions = allTransactions.filter(transaction => {
    const transactionDate = new Date(transaction.date);
    return transactionDate >= startDate && transactionDate <= endDate;
  });

  const creditEntries = allCreditEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  // Calculate comprehensive business metrics
  const totalSales = cashEntries
    .filter(entry => entry.type === "inflow" && entry.category === "Sales")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalCOGS = cashEntries
    .filter(entry => entry.type === "outflow" && entry.category === "COGS")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const profitMargin = totalSales > 0 ? ((totalSales - totalCOGS) / totalSales) * 100 : 0;

  const stockLevels = items.map(item => ({
    name: item.name,
    currentStock: parseFloat(item.currentStock),
    minStock: parseFloat(item.minStock),
    stockRatio: parseFloat(item.currentStock) / parseFloat(item.minStock)
  }));

  const customerPaymentPatterns = creditEntries.map(entry => ({
    customer: entry.customerSupplier,
    amount: parseFloat(entry.amount),
    isSettled: entry.isSettled,
    daysSinceCreated: Math.floor((new Date().getTime() - new Date(entry.date).getTime()) / (1000 * 60 * 60 * 24))
  }));

  return {
    marketPatterns: [
      `Total sales: ₹${totalSales.toFixed(2)}`,
      `Profit margin: ${profitMargin.toFixed(1)}%`,
      `Number of transactions: ${transactions.length}`,
      `Average transaction value: ₹${transactions.length > 0 ? (totalSales / transactions.length).toFixed(2) : 0}`
    ],
    operationalRhythms: [
      `Inventory items managed: ${items.length}`,
      `Low stock items: ${stockLevels.filter(item => item.stockRatio <= 1).length}`,
      `Average stock ratio: ${stockLevels.length > 0 ? (stockLevels.reduce((sum, item) => sum + item.stockRatio, 0) / stockLevels.length).toFixed(2) : 0}`
    ],
    customerBehaviors: [
      `Credit customers: ${creditEntries.length}`,
      `Settlement rate: ${creditEntries.length > 0 ? ((creditEntries.filter(entry => entry.isSettled).length / creditEntries.length) * 100).toFixed(1) : 0}%`,
      `Average payment delay: ${customerPaymentPatterns.length > 0 ? (customerPaymentPatterns.reduce((sum, pattern) => sum + pattern.daysSinceCreated, 0) / customerPaymentPatterns.length).toFixed(1) : 0} days`
    ],
    financialTrends: [
      `Cash flow positive entries: ${cashEntries.filter(entry => entry.type === "inflow").length}`,
      `Operating expenses: ₹${cashEntries.filter(entry => entry.type === "outflow" && entry.category !== "COGS").reduce((sum, entry) => sum + parseFloat(entry.amount), 0).toFixed(2)}`,
      `Gross profit: ₹${(totalSales - totalCOGS).toFixed(2)}`
    ],
    riskFactors: [
      `Overdue credits: ${creditEntries.filter(entry => !entry.isSettled && Math.floor((new Date().getTime() - new Date(entry.date).getTime()) / (1000 * 60 * 60 * 24)) > 30).length}`,
      `Out of stock items: ${items.filter(item => parseFloat(item.currentStock) === 0).length}`,
      `High-risk stock levels: ${stockLevels.filter(item => item.stockRatio < 0.5).length}`
    ],
    opportunities: [
      `High-margin products: ${items.filter(item => parseFloat(item.sellingPrice) / parseFloat(item.costPrice) > 1.5).length}`,
      `Repeat customers: ${[...new Set(creditEntries.map(entry => entry.customerSupplier))].length}`,
      `Inventory optimization potential: ${stockLevels.filter(item => item.stockRatio > 3).length} overstocked items`
    ]
  };
}

/**
 * Master function to generate all types of generative insights
 */
export async function generateAllGenerativeInsights(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    const [patterns, predictions, hypotheses, synthesis, opportunities] = await Promise.all([
      generatePatternInsights(dateRange),
      generatePredictiveScenarios(dateRange),
      generateStrategicHypotheses(dateRange),
      generateCrossFunctionalSynthesis(dateRange),
      generateOpportunityInsights(dateRange)
    ]);

    // Combine all insights with unique IDs
    const allInsights = [
      ...patterns.map(insight => ({ ...insight, id: `pattern_${Date.now()}_${Math.random()}` })),
      ...predictions.map(insight => ({ ...insight, id: `prediction_${Date.now()}_${Math.random()}` })),
      ...hypotheses.map(insight => ({ ...insight, id: `hypothesis_${Date.now()}_${Math.random()}` })),
      ...synthesis.map(insight => ({ ...insight, id: `synthesis_${Date.now()}_${Math.random()}` })),
      ...opportunities.map(insight => ({ ...insight, id: `opportunity_${Date.now()}_${Math.random()}` }))
    ];

    // Sort by confidence score and return top insights
    return allInsights
      .sort((a, b) => (b.confidence || 0) - (a.confidence || 0))
      .slice(0, 12); // Return top 12 insights across all categories
    
  } catch (error) {
    console.error("Error generating all generative insights:", error);
    return [];
  }
}