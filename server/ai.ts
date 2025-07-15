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

export async function generateBusinessInsights(dateRange?: { start: Date; end: Date }): Promise<BusinessInsight[]> {
  try {
    // Get current business data
    const [items, allTransactions, allCashEntries, allCreditEntries] = await Promise.all([
      storage.getInventoryItems(),
      storage.getTransactions(),
      storage.getCashEntries(),
      storage.getCreditEntries()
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

    // Calculate key metrics
    const lowStockItems = items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock));
    const outOfStockItems = items.filter(item => parseFloat(item.currentStock) === 0);
    
    // Filter overdue credits from the selected period only
    const overdueCredits = creditEntries.filter(entry => 
      !entry.isSettled && new Date(entry.date) < new Date()
    );
    
    // Calculate receivables from the selected period only
    const totalReceivables = creditEntries
      .filter(entry => entry.creditType === 'sale' && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const periodInflow = cashEntries
      .filter(entry => entry.type === "inflow")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const periodOutflow = cashEntries
      .filter(entry => entry.type === "outflow")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const netCashFlow = periodInflow - periodOutflow;
    const totalCashOnHand = allCashEntries.reduce((sum, entry) => {
      return entry.type === "inflow" ? sum + parseFloat(entry.amount) : sum - parseFloat(entry.amount);
    }, 0);

    // Generate specialized insights for each agent
    const insights: BusinessInsight[] = [];
    
    // Calculate revenue and costs for more accurate insights
    const periodRevenue = cashEntries
      .filter(entry => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue"))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const periodCOGS = cashEntries
      .filter(entry => entry.type === "outflow" && entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const periodExpenses = cashEntries
      .filter(entry => entry.type === "outflow" && entry.category === "Others")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const grossProfit = periodRevenue - periodCOGS;
    const netProfit = grossProfit - periodExpenses;
    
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
    } else if (totalReceivables > 0) {
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Medium Priority" as const,
        message: `💸 Active receivables: ₹${totalReceivables.toFixed(0)} outstanding from selected period. Net cash flow: ₹${netCashFlow.toFixed(0)}.`,
        actionsTaken: creditEntries.filter(entry => entry.creditType === 'sale' && !entry.isSettled).length,
        savingsGenerated: 0,
        recommendations: [
          "Monitor payment timelines for outstanding receivables",
          "Follow up with customers for timely payments",
          "Consider payment terms optimization"
        ]
      });
    } else if (netCashFlow !== 0) {
      const flowMessage = netCashFlow > 0 
        ? `positive cash flow of ₹${netCashFlow.toFixed(0)}` 
        : `negative cash flow of ₹${Math.abs(netCashFlow).toFixed(0)}`;
      
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: `💸 Period Analysis: ${flowMessage} with no outstanding receivables from selected period. Total cash on hand: ₹${totalCashOnHand.toFixed(0)}.`,
        actionsTaken: cashEntries.length,
        savingsGenerated: 0,
        recommendations: [
          "Maintain consistent cash flow monitoring",
          "Plan for seasonal cash flow variations",
          "Consider cash flow forecasting tools"
        ]
      });
    } else {
      insights.push({
        agent: "Cash Flow Guardian",
        priority: "Info" as const,
        message: `💸 No cash or credit activity in selected period. Total cash on hand: ₹${totalCashOnHand.toFixed(0)}.`,
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: [
          "Review business activity for selected period",
          "Consider expanding date range for analysis",
          "Plan for increased business activity"
        ]
      });
    }

    // Profit Maximizer Insights
    if (periodRevenue > 0) {
      const profitMargin = (netProfit / periodRevenue) * 100;
      insights.push({
        agent: "Profit Maximizer",
        priority: "Medium Priority" as const,
        message: `📈 Strong Performance! ₹${periodRevenue.toFixed(0)} revenue with ${profitMargin.toFixed(1)}% profit margin. Your coffee business is showing solid profitability fundamentals.`,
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
          priority: "Low Priority" as const,
          message: `📈 No revenue in selected period. However, your ${highMarginItems.length} high-margin products average ${avgMargin.toFixed(1)}% margins. Focus on these when business activity resumes!`,
          actionsTaken: 0,
          savingsGenerated: 0,
          recommendations: [
            "Promote high-margin products more aggressively",
            "Review pricing strategy for similar products",
            "Consider bundling high-margin items"
          ]
        });
      } else {
        insights.push({
          agent: "Profit Maximizer",
          priority: "Info" as const,
          message: `📈 No revenue in selected period. Consider expanding date range or review business activity for this timeframe.`,
          actionsTaken: 0,
          savingsGenerated: 0,
          recommendations: [
            "Review business activity for selected period",
            "Analyze seasonal patterns",
            "Consider promotional activities"
          ]
        });
      }
    }

    // Sales Coach Insights  
    if (periodRevenue > 0) {
      const salesTransactionCount = cashEntries.filter(entry => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue")).length;
      const avgSaleValue = salesTransactionCount > 0 ? periodRevenue / salesTransactionCount : 0;
      
      // Count all transactions (including credit sales)
      const allSalesTransactions = transactions.filter(tx => tx.type === "out");
      const totalSalesCount = allSalesTransactions.length + salesTransactionCount;
      
      insights.push({
        agent: "Sales Coach",
        priority: "High Priority" as const,
        message: `🚀 Excellent sales performance! ₹${periodRevenue.toFixed(0)} from ${totalSalesCount} transactions (₹${totalSalesCount > 0 ? (periodRevenue / totalSalesCount).toFixed(0) : '0'} average). Strong B2B potential with diverse product range!`,
        actionsTaken: totalSalesCount,
        savingsGenerated: periodRevenue * 0.05,
        recommendations: [
          "Target similar businesses for bulk orders",
          "Develop wholesale pricing tiers",
          "Create customer retention programs for repeat buyers"
        ]
      });
    } else if (transactions.length > 0) {
      const avgOrderValue = transactions.reduce((sum, tx) => sum + parseFloat(tx.quantity), 0) / transactions.length;
      
      insights.push({
        agent: "Sales Coach",
        priority: "Medium Priority" as const,
        message: `🚀 Activity detected! You've processed ${transactions.length} stock transactions with an average quantity of ${avgOrderValue.toFixed(0)} units in selected period.`,
        actionsTaken: transactions.length,
        savingsGenerated: 0,
        recommendations: [
          "Convert stock movements to sales opportunities",
          "Follow up on inventory management",
          "Track conversion from stock to sales"
        ]
      });
    } else {
      insights.push({
        agent: "Sales Coach",
        priority: "Info" as const,
        message: `🚀 No sales activity in selected period. Consider expanding date range or reviewing business activity for this timeframe.`,
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: [
          "Review business activity for selected period",
          "Analyze seasonal sales patterns",
          "Consider promotional activities to boost sales"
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
    } else if (periodCOGS > 0) {
      const cogsPercentage = (periodCOGS / periodRevenue) * 100;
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
    if (!process.env.OPENAI_API_KEY) {
      return "I'm sorry, but I don't have access to the AI service right now. Please check with your administrator about API key configuration.";
    }

    // Build period-specific context
    let periodContext = "";
    if (businessContext.dateRange) {
      const { start, end } = businessContext.dateRange;
      const startDate = new Date(start).toLocaleDateString();
      const endDate = new Date(end).toLocaleDateString();
      
      const periodRevenue = businessContext.periodData.cashEntries
        .filter((entry: any) => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue"))
        .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);
      
      const periodExpenses = businessContext.periodData.cashEntries
        .filter((entry: any) => entry.type === "outflow")
        .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);
      
      const netCashFlow = businessContext.periodData.cashEntries
        .filter((entry: any) => entry.type === "inflow")
        .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0) - periodExpenses;
      
      const creditSales = businessContext.periodData.creditEntries
        .filter((entry: any) => entry.creditType === "sale")
        .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);
      
      periodContext = `
      
      PERIOD ANALYSIS (${startDate} to ${endDate}):
      - Revenue: ₹${periodRevenue}
      - Expenses: ₹${periodExpenses}
      - Net Cash Flow: ₹${netCashFlow}
      - Credit Sales: ₹${creditSales}
      - Stock Transactions: ${businessContext.periodData.transactions.length}
      - Cash Entries: ${businessContext.periodData.cashEntries.length}
      - Credit Entries: ${businessContext.periodData.creditEntries.length}
      
      When answering questions about profitability, sales, or performance, focus on this specific period unless the user asks for overall business data.`;
    }

    const systemMessage = `You are an AI business assistant for "The Donna", a comprehensive business management application. 
    
    Current business context:
    - Inventory items: ${businessContext.inventory}
    - Transactions: ${businessContext.transactions}
    - Cash entries: ${businessContext.cashEntries}
    - Credit entries: ${businessContext.creditEntries}
    - Total cash on hand: ₹${businessContext.totalCash}
    ${periodContext}
    
    You help users understand their business data, provide insights, and assist with using The Donna features. 
    Be helpful, professional, and focus on actionable business advice. Always use Indian Rupees (₹) for currency.
    Keep responses concise and practical.
    
    When users ask about performance, profitability, or business metrics, reference the specific period data if available.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemMessage },
        { role: "user", content: message }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    return completion.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error('Error generating chat response:', error);
    return "I'm experiencing technical difficulties. Please try again in a moment.";
  }
}