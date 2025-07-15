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

    const netCashFlow = monthlyInflow - monthlyOutflow;
    const totalCashOnHand = cashEntries.reduce((sum, entry) => {
      return entry.type === "inflow" ? sum + parseFloat(entry.amount) : sum - parseFloat(entry.amount);
    }, 0);

    // Generate specialized insights for each agent
    const insights: BusinessInsight[] = [];
    
    // Cash Flow Guardian Insights
    if (overdueCredits.length > 0) {
      const overdueAmount = overdueCredits.reduce((sum, credit) => sum + parseFloat(credit.amount), 0);
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "High Priority" as const,
        message: `🚨 Urgent Cash Alert: ₹${overdueAmount.toFixed(0)} in receivables are overdue from ${overdueCredits.length} clients. Prompt follow-up can boost your immediate cash by 15%.`,
        actionsTaken: overdueCredits.length,
        savingsGenerated: overdueAmount * 0.15,
        recommendations: [
          "Send payment reminders to overdue clients",
          "Offer early payment discounts",
          "Review credit terms for future sales"
        ]
      });
    } else if (totalCashOnHand > 0) {
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Low Priority" as const,
        message: `💸 You've got ₹${totalCashOnHand.toFixed(0)} on hand — nice! Your cash flow is ${netCashFlow > 0 ? 'positive' : 'needs attention'} this month.`,
        actionsTaken: 1,
        savingsGenerated: 0,
        recommendations: [
          "Consider investing excess cash in short-term opportunities",
          "Maintain cash reserves for operational needs"
        ]
      });
    }

    // Profit Maximizer Insights
    if (items.length > 0) {
      const highMarginItems = items.filter(item => parseFloat(item.sellingPrice) > parseFloat(item.costPrice) * 1.3);
      if (highMarginItems.length > 0) {
        const avgMargin = highMarginItems.reduce((sum, item) => {
          const margin = ((parseFloat(item.sellingPrice) - parseFloat(item.costPrice)) / parseFloat(item.sellingPrice)) * 100;
          return sum + margin;
        }, 0) / highMarginItems.length;

        insights.push({
          agent: "Profit Maximizer",
          priority: "Medium Priority" as const,
          message: `📈 Margin Opportunity: Your ${highMarginItems.length} high-margin products average ${avgMargin.toFixed(1)}% margins. Focus marketing on these profit drivers!`,
          actionsTaken: highMarginItems.length,
          savingsGenerated: avgMargin * 100,
          recommendations: [
            "Promote high-margin products more aggressively",
            "Review pricing strategy for similar products",
            "Consider bundling high-margin items"
          ]
        });
      }
    }

    // Sales Coach Insights  
    if (transactions.length > 0) {
      const recentTransactions = transactions.slice(-10);
      const avgOrderValue = recentTransactions.reduce((sum, tx) => sum + parseFloat(tx.quantity) * parseFloat(tx.unitPrice), 0) / recentTransactions.length;
      
      insights.push({
        agent: "Sales Coach",
        priority: "Medium Priority" as const,
        message: `🚀 Sales momentum building! You've processed ${recentTransactions.length} recent orders with an average value of ₹${avgOrderValue.toFixed(0)}. Time to capitalize!`,
        actionsTaken: recentTransactions.length,
        savingsGenerated: avgOrderValue * 0.1,
        recommendations: [
          "Create targeted campaigns for repeat customers",
          "Upsell complementary products",
          "Implement customer loyalty programs"
        ]
      });
    }

    // Efficiency Orchestrator Insights
    if (lowStockItems.length > 0) {
      insights.push({
        agent: "Efficiency Orchestrator",
        priority: "High Priority" as const,
        message: `⚙️ Process Alert: ${lowStockItems.length} items are running low on stock. Automate reordering to prevent stockouts and save 3 hours weekly!`,
        actionsTaken: lowStockItems.length,
        savingsGenerated: 1500, // Value of time saved
        recommendations: [
          "Set up automated reorder points",
          "Review supplier lead times",
          "Implement just-in-time inventory management"
        ]
      });
    }

    // Growth Catalyst Insights
    if (netCashFlow > 0 && totalCashOnHand > 10000) {
      insights.push({
        agent: "Growth Catalyst",
        priority: "Low Priority" as const,
        message: `🌟 Growth Opportunity: Your positive cash flow of ₹${netCashFlow.toFixed(0)} indicates readiness for expansion. Consider investing in growth initiatives!`,
        actionsTaken: 1,
        savingsGenerated: netCashFlow * 0.2,
        recommendations: [
          "Explore new product categories",
          "Invest in marketing automation",
          "Consider expanding to new markets"
        ]
      });
    }

    // If no real insights, provide motivational fallback
    if (insights.length === 0) {
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: "💡 Ready to optimize your business! Add inventory, cash entries, and credit data to unlock powerful AI insights and recommendations.",
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: [
          "Add inventory items to track stock levels",
          "Record cash transactions for flow analysis",
          "Set up credit entries for receivables tracking"
        ]
      });
    }

    return insights;

  } catch (error) {
    console.error('Error generating business insights:', error);
    // Return fallback insights if AI fails
    return [
      {
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: "🔄 AI insights temporarily unavailable. Add more business data for intelligent analysis and recommendations.",
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: ["Add cash entries", "Record credit transactions", "Update inventory data"]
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

export async function generateChatResponse(message: string, businessContext: any): Promise<string> {
  try {
    const prompt = `
    You are Donna, an AI business assistant integrated into a comprehensive business management application called "The Donna". 

    Current business context:
    ${JSON.stringify(businessContext, null, 2)}

    User question: "${message}"

    You have access to the user's business data including:
    - Inventory items and stock levels
    - Cash flow entries (inflows and outflows)
    - Credit entries (receivables and payables)
    - Transaction history
    - Business insights and recommendations

    Provide a helpful, conversational response that:
    1. Directly addresses the user's question
    2. Uses their actual business data when relevant
    3. Offers actionable advice or insights
    4. Maintains a friendly, supportive tone
    5. Suggests specific features in The Donna that could help

    Keep responses concise but informative. Use Indian Rupees (₹) for monetary values.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 500,
    });

    return response.choices[0].message.content || "I apologize, but I'm having trouble processing your request right now. Please try again.";
  } catch (error) {
    console.error('Error generating chat response:', error);
    return "I'm temporarily unavailable. Please try again in a moment or check your connection.";
  }
}