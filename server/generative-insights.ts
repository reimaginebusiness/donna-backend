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
    
    const prompt = `You are an advanced AI business analyst with the warm, caring personality of a trusted mentor. 
Analyze this business data and discover hidden patterns that would help a small business owner.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create 2-3 pattern discovery insights. For each insight, respond with exactly this JSON structure:

{
  "insights": [
    {
      "type": "pattern_discovery",
      "title": "Brief descriptive title",
      "narrative": "Look at what I discovered about your business... (warm, encouraging analysis with specific numbers)",
      "confidence": 0.8,
      "dataSource": ["sales_data", "inventory_patterns", "customer_behavior"],
      "generatedActions": [
        {
          "action": "Specific actionable step",
          "priority": "high",
          "estimatedImpact": "Potential financial or operational impact",
          "timeframe": "1-2 weeks"
        }
      ],
      "agentPersona": "profit-maximizer",
      "createdAt": "${new Date().toISOString()}"
    }
  ]
}

Use encouraging tone like "Look at what I discovered..." Focus on patterns the owner might not notice. Include specific numbers from their actual business data. Return valid JSON format.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return (result.insights || []).map((insight: any) => ({
      ...insight,
      id: `pattern_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(insight.createdAt || new Date())
    }));
    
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
    
    const prompt = `You are a wise business advisor who cares deeply about helping small business owners succeed.
Based on this business data, create 2-3 predictive scenarios for the next 3 months.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create scenarios using exactly this JSON structure format:

{
  "insights": [
    {
      "type": "predictive_scenario",
      "title": "3-Month Business Forecast: [Optimistic/Realistic/Conservative]",
      "narrative": "Here's what I see coming for your business... (warm prediction with specific numbers)",
      "confidence": 0.7,
      "dataSource": ["cash_flow_trends", "sales_patterns", "market_analysis"],
      "generatedActions": [
        {
          "action": "Preparation step for this scenario",
          "priority": "medium",
          "estimatedImpact": "Expected outcome",
          "timeframe": "next 3 months"
        }
      ],
      "agentPersona": "cash-flow-guardian",
      "createdAt": "${new Date().toISOString()}"
    }
  ]
}

Use encouraging tone like "Here's what I see coming..." Include optimistic, realistic, and conservative scenarios. Base predictions on current trends with specific numbers. Return valid JSON.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", 
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return (result.insights || []).map((insight: any) => ({
      ...insight,
      id: `prediction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(insight.createdAt || new Date())
    }));
    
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
    
    const prompt = `You are a strategic business mentor who helps small business owners think bigger about their potential.
Based on this business data, generate strategic hypotheses they could test.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create strategic hypotheses using exactly this JSON structure format:

{
  "insights": [
    {
      "type": "strategic_hypothesis",
      "title": "Growth Hypothesis: [Brief Description]",
      "narrative": "I have an idea that could transform your business... (supportive analysis with specific opportunities)",
      "confidence": 0.6,
      "dataSource": ["growth_patterns", "market_opportunities", "operational_efficiency"],
      "generatedActions": [
        {
          "action": "Test this hypothesis with a small pilot",
          "priority": "medium",
          "estimatedImpact": "Potential growth outcome",
          "timeframe": "4-6 weeks"
        }
      ],
      "agentPersona": "sales-coach",
      "createdAt": "${new Date().toISOString()}"
    }
  ]
}

Use supportive mentor tone like "I have an idea that could transform your business..." Focus on growth opportunities. Suggest testable hypotheses with clear success metrics. Return valid JSON.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.6,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return (result.insights || []).map((insight: any) => ({
      ...insight,
      id: `hypothesis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(insight.createdAt || new Date())
    }));
    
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
    
    const prompt = `You are a holistic business advisor who sees connections others miss.
Analyze this business data to find insights that span across different business functions.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create cross-functional insights using exactly this JSON structure format:

{
  "insights": [
    {
      "type": "cross_functional_synthesis",
      "title": "Connected Systems: [Brief Description]",
      "narrative": "I noticed something interesting when I looked at your whole business... (caring analysis connecting different areas)",
      "confidence": 0.7,
      "dataSource": ["sales_operations", "finance_inventory", "cross_functional_patterns"],
      "generatedActions": [
        {
          "action": "Coordinated improvement across functions",
          "priority": "medium",
          "estimatedImpact": "Systemic business improvement",
          "timeframe": "2-4 weeks"
        }
      ],
      "agentPersona": "efficiency-orchestrator",
      "createdAt": "${new Date().toISOString()}"
    }
  ]
}

Use caring advisor tone like "I noticed something interesting..." Connect patterns between sales, operations, finance, and inventory. Show how improvements in one area benefit others. Return valid JSON.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return (result.insights || []).map((insight: any) => ({
      ...insight,
      id: `synthesis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(insight.createdAt || new Date())
    }));
    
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
    
    const prompt = `You are an opportunity-spotting business mentor who helps owners see untapped potential.
Analyze this business data to identify hidden opportunities for growth and optimization.

Business Data Context:
${JSON.stringify(businessData, null, 2)}

Create opportunity insights using exactly this JSON structure format:

{
  "insights": [
    {
      "type": "opportunity_generation",
      "title": "Hidden Opportunity: [Brief Description]",
      "narrative": "I found some hidden gems in your business data... (excited analysis of untapped potential)",
      "confidence": 0.75,
      "dataSource": ["revenue_opportunities", "efficiency_gaps", "market_segments"],
      "generatedActions": [
        {
          "action": "Capitalize on this opportunity",
          "priority": "high",
          "estimatedImpact": "Potential revenue or savings",
          "timeframe": "2-3 weeks"
        }
      ],
      "agentPersona": "profit-maximizer",
      "createdAt": "${new Date().toISOString()}"
    }
  ]
}

Use excited mentor tone like "I found some hidden gems..." Identify untapped revenue opportunities and efficiency improvements. Use actual business metrics to quantify potential. Return valid JSON.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"insights": []}');
    return (result.insights || []).map((insight: any) => ({
      ...insight,
      id: `opportunity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(insight.createdAt || new Date())
    }));
    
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
  const endDate = dateRange?.end || new Date();

  // Filter data based on date range
  const cashEntries = allCashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const transactions = allTransactions.filter(transaction => {
    const transactionDate = new Date(transaction.date || transaction.createdAt || new Date());
    return transactionDate >= startDate && transactionDate <= endDate;
  });

  const creditEntries = allCreditEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const businessDrivers = allBusinessDrivers.filter(driver => {
    const driverDate = new Date(driver.date);
    return driverDate >= startDate && driverDate <= endDate;
  });

  // Calculate comprehensive business metrics using same logic as ProfitLens
  const salesFromCash = cashEntries
    .filter(entry => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue"))
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const salesFromCredit = creditEntries
    .filter(entry => entry.category === "Sales")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalSales = salesFromCash + salesFromCredit;

  const cogsFromCash = cashEntries
    .filter(entry => entry.type === "outflow" && entry.category === "COGS")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const cogsFromCredit = creditEntries
    .filter(entry => entry.category === "Purchase")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalCOGS = cogsFromCash + cogsFromCredit;
  const grossProfit = totalSales - totalCOGS;
  const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

  // Cash flow calculations
  const totalInflow = cashEntries
    .filter(entry => entry.type === "inflow")
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const totalOutflow = cashEntries
    .filter(entry => entry.type === "outflow") 
    .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

  const netCashFlow = totalInflow - totalOutflow;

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
      `High-margin products: ${items.filter(item => parseFloat(item.unitPrice) > 0).length}`,
      `Repeat customers: ${Array.from(new Set(creditEntries.map(entry => entry.customerSupplier))).length}`,
      `Inventory optimization potential: ${stockLevels.filter(item => item.stockRatio > 3).length} overstocked items`
    ]
  };
}

/**
 * Master function to generate all types of generative insights
 */
export async function generateAllGenerativeInsights(dateRange?: { start: Date; end: Date }): Promise<GenerativeInsight[]> {
  try {
    // Start with pattern insights and predictive scenarios as they're most reliable
    const [patterns, predictions] = await Promise.all([
      generatePatternInsights(dateRange),
      generatePredictiveScenarios(dateRange)
    ]);

    // Only generate others if we have some data
    let hypotheses: GenerativeInsight[] = [];
    let synthesis: GenerativeInsight[] = [];
    let opportunities: GenerativeInsight[] = [];
    
    if (patterns.length > 0 || predictions.length > 0) {
      [hypotheses, synthesis, opportunities] = await Promise.all([
        generateStrategicHypotheses(dateRange),
        generateCrossFunctionalSynthesis(dateRange),
        generateOpportunityInsights(dateRange)
      ]);
    }

    // Combine all insights
    const allInsights = [
      ...patterns,
      ...predictions, 
      ...hypotheses,
      ...synthesis,
      ...opportunities
    ].filter(insight => insight && insight.title); // Filter out any invalid insights

    // Sort by confidence score and return top insights
    return allInsights
      .sort((a, b) => (b.confidence || 0) - (a.confidence || 0))
      .slice(0, 8); // Return top 8 insights to avoid overwhelming UI
    
  } catch (error) {
    console.error("Error generating all generative insights:", error);
    return [];
  }
}