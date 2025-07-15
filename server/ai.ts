import OpenAI from "openai";
import { storage } from "./storage";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface BusinessInsight {
  agent: string;
  priority: "High Priority" | "Medium Priority" | "Low Priority" | "Info";
  message: string;
  actionsTaken: number;
  savingsGenerated: number;
  recommendations: string[];
}

export async function generateBusinessInsights(): Promise<BusinessInsight[]> {
  try {
    // Get current business data
    const [items, transactions, cashEntries, creditEntries] = await Promise.all([
      storage.getInventoryItems(),
      storage.getTransactions(),
      storage.getCashEntries(),
      storage.getCreditEntries()
    ]);

    // Calculate key metrics
    const lowStockItems = items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock));
    const outOfStockItems = items.filter(item => parseFloat(item.currentStock) === 0);
    const overdueCredits = creditEntries.filter(entry => 
      !entry.isSettled && new Date(entry.dueDate) < new Date()
    );
    const totalReceivables = creditEntries
      .filter(entry => entry.creditType === 'sale' && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const thisMonthCash = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() === currentMonth && entryDate.getFullYear() === currentYear;
    });

    const monthlyInflow = thisMonthCash
      .filter(entry => entry.type === "inflow")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const monthlyOutflow = thisMonthCash
      .filter(entry => entry.type === "outflow")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    // Create business context for AI
    const businessContext = {
      inventory: {
        totalItems: items.length,
        lowStockItems: lowStockItems.length,
        outOfStockItems: outOfStockItems.length,
        categories: [...new Set(items.map(item => item.category))],
      },
      cashFlow: {
        monthlyInflow,
        monthlyOutflow,
        netCashFlow: monthlyInflow - monthlyOutflow,
        entriesCount: cashEntries.length,
      },
      credit: {
        totalReceivables,
        overdueCredits: overdueCredits.length,
        totalCredits: creditEntries.length,
      },
      transactions: {
        totalTransactions: transactions.length,
        recentTransactions: transactions.slice(-5),
      }
    };

    const prompt = `
    You are Donna, an AI business advisor analyzing a company's financial and operational data. 
    Generate 4 specific, actionable business insights based on this data:

    Business Context: ${JSON.stringify(businessContext, null, 2)}

    For each insight, provide:
    1. Agent name (Cash Flow Guardian, Sales Coach, Profit Maximizer, or Efficiency Orchestrator)
    2. Priority level (High Priority, Medium Priority, Low Priority, or Info)
    3. Specific message about the current situation with concrete numbers
    4. Actionable recommendations

    Focus on:
    - Cash flow optimization
    - Inventory management
    - Credit collection
    - Revenue opportunities
    - Cost reduction
    - Process improvements

    Return as JSON object with 'insights' array:
    {
      "insights": [
        {
          "agent": "Cash Flow Guardian",
          "priority": "High Priority",
          "message": "specific observation with numbers",
          "recommendations": ["action 1", "action 2"]
        }
      ]
    }

    Use Indian Rupees (₹) for all monetary values.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2000,
    });

    const aiResponse = JSON.parse(response.choices[0].message.content || '{"insights": []}');
    const insights = aiResponse.insights || aiResponse || [];
    
    // Calculate performance metrics
    const totalActionsAvailable = lowStockItems.length + overdueCredits.length + outOfStockItems.length;
    const potentialSavings = Math.max(0, totalReceivables * 0.05); // 5% of receivables as potential savings

    return Array.isArray(insights) ? insights.map((insight: any, index: number) => ({
      ...insight,
      actionsTaken: Math.max(0, totalActionsAvailable - index),
      savingsGenerated: potentialSavings / 4, // Distribute across 4 agents
    })) : [];

  } catch (error) {
    console.error('Error generating business insights:', error);
    // Return fallback insights if AI fails
    return [
      {
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: "AI insights temporarily unavailable. Add more business data for better analysis.",
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: ["Add cash entries", "Record credit transactions"]
      }
    ];
  }
}

export async function generateInventoryRecommendations(items: any[]): Promise<string[]> {
  if (items.length === 0) return ["Add inventory items to receive AI recommendations"];

  try {
    const prompt = `
    Analyze this inventory data and provide 3 specific recommendations:
    ${JSON.stringify(items, null, 2)}

    Focus on:
    - Stock level optimization
    - Cost reduction opportunities
    - Supplier management
    - Inventory turnover

    Return as JSON array of strings.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"recommendations": []}');
    return result.recommendations || [];
  } catch (error) {
    console.error('Error generating inventory recommendations:', error);
    return ["AI recommendations temporarily unavailable"];
  }
}

export async function generateCashFlowAnalysis(cashEntries: any[]): Promise<string> {
  if (cashEntries.length === 0) return "Add cash entries to receive AI-powered cash flow analysis";

  try {
    const prompt = `
    Analyze this cash flow data and provide insights:
    ${JSON.stringify(cashEntries, null, 2)}

    Provide a brief analysis focusing on:
    - Cash flow trends
    - Seasonal patterns
    - Risk assessment
    - Optimization opportunities

    Return as JSON with 'analysis' field containing a concise paragraph.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 300,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"analysis": ""}');
    return result.analysis || "Analysis unavailable";
  } catch (error) {
    console.error('Error generating cash flow analysis:', error);
    return "AI analysis temporarily unavailable";
  }
}