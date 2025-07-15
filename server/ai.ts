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
    
    // Calculate revenue and costs for more accurate insights
    const monthlyRevenue = thisMonthCash
      .filter(entry => entry.type === "inflow" && entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const monthlyCOGS = thisMonthCash
      .filter(entry => entry.type === "outflow" && entry.category === "COGS/COS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const monthlyExpenses = thisMonthCash
      .filter(entry => entry.type === "outflow" && entry.category === "Expenses")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const grossProfit = monthlyRevenue - monthlyCOGS;
    const netProfit = grossProfit - monthlyExpenses;
    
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
      const receivableMessage = totalReceivables > 0 
        ? `₹${totalReceivables.toFixed(0)} in receivables outstanding.` 
        : "All credit accounts settled.";
      
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: `💸 Excellent cash position! ₹${totalCashOnHand.toFixed(0)} on hand with ₹${netCashFlow.toFixed(0)} net flow this month. ${receivableMessage}`,
        actionsTaken: 3,
        savingsGenerated: 0,
        recommendations: [
          "Maintain healthy cash reserves for operations",
          "Consider reinvesting surplus into growth opportunities",
          "Monitor cash flow trends for seasonal planning"
        ]
      });
    }

    // Profit Maximizer Insights
    if (monthlyRevenue > 0) {
      const profitMargin = (netProfit / monthlyRevenue) * 100;
      insights.push({
        agent: "Profit Maximizer",
        priority: "Medium Priority" as const,
        message: `📈 Strong Performance! ₹${monthlyRevenue.toFixed(0)} revenue with ${profitMargin.toFixed(1)}% profit margin. Your coffee business is showing solid profitability fundamentals.`,
        actionsTaken: 4,
        savingsGenerated: netProfit * 0.1,
        recommendations: [
          "Analyze which products drive the highest margins",
          "Consider premium pricing for specialty items",
          "Optimize supplier costs for better COGS ratios"
        ]
      });
    } else if (items.length > 0) {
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
    if (monthlyRevenue > 0) {
      const salesTransactionCount = thisMonthCash.filter(entry => entry.type === "inflow" && entry.category === "Sales").length;
      const avgSaleValue = monthlyRevenue / salesTransactionCount;
      
      // Count all transactions (including credit sales)
      const allSalesTransactions = transactions.filter(tx => tx.type === "out");
      const totalSalesCount = allSalesTransactions.length + salesTransactionCount;
      
      insights.push({
        agent: "Sales Coach",
        priority: "High Priority" as const,
        message: `🚀 Excellent sales performance! ₹${monthlyRevenue.toFixed(0)} from ${totalSalesCount} transactions (₹${(monthlyRevenue / totalSalesCount).toFixed(0)} average). Strong B2B potential with diverse product range!`,
        actionsTaken: totalSalesCount,
        savingsGenerated: monthlyRevenue * 0.05,
        recommendations: [
          "Target similar businesses for bulk orders",
          "Develop wholesale pricing tiers",
          "Create customer retention programs for repeat buyers"
        ]
      });
    } else if (transactions.length > 0) {
      const recentTransactions = transactions.slice(-10);
      const avgOrderValue = recentTransactions.reduce((sum, tx) => sum + parseFloat(tx.quantity), 0) / recentTransactions.length;
      
      insights.push({
        agent: "Sales Coach",
        priority: "Medium Priority" as const,
        message: `🚀 Sales momentum building! You've processed ${recentTransactions.length} recent orders with an average quantity of ${avgOrderValue.toFixed(0)} units. Time to capitalize!`,
        actionsTaken: recentTransactions.length,
        savingsGenerated: avgOrderValue * 10,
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
    } else if (monthlyCOGS > 0) {
      const cogsPercentage = (monthlyCOGS / monthlyRevenue) * 100;
      insights.push({
        agent: "Efficiency Orchestrator",
        priority: "Low Priority" as const,
        message: `⚙️ Cost Optimization: Your COGS is ${cogsPercentage.toFixed(1)}% of revenue. Well-managed supply chain with room for bulk purchasing advantages.`,
        actionsTaken: 1,
        savingsGenerated: monthlyCOGS * 0.05,
        recommendations: [
          "Negotiate better rates with coffee bean suppliers",
          "Consider bulk purchasing for better unit costs",
          "Track cost trends to optimize inventory timing"
        ]
      });
    }

    // Growth Catalyst Insights
    if (netCashFlow > 0 && totalCashOnHand > 10000) {
      insights.push({
        agent: "Growth Catalyst",
        priority: "Medium Priority" as const,
        message: `🌟 Growth Ready! ₹${netCashFlow.toFixed(0)} positive cash flow and strong profit margins create perfect conditions for scaling your coffee business.`,
        actionsTaken: 2,
        savingsGenerated: netCashFlow * 0.15,
        recommendations: [
          "Expand product line with tea variants and accessories",
          "Develop subscription model for regular customers",
          "Partner with more cafés for consistent bulk orders"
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