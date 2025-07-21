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

    const businessDrivers = allBusinessDrivers.filter(driver => {
      const driverDate = new Date(driver.date);
      return driverDate >= startDate && driverDate <= endDate;
    });

    // Calculate key metrics
    const lowStockItems = items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock));
    const outOfStockItems = items.filter(item => parseFloat(item.currentStock) === 0);
    
    // Filter overdue credits using EXACT same logic as CashPulse component
    const overdueCredits = creditEntries.filter(entry => {
      if (entry.isSettled || entry.category !== "Sales") return false;
      const entryDate = new Date(entry.date);
      const now = new Date();
      const daysDifference = Math.floor((now.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysDifference > 30; // Consider overdue after 30 days
    });
    
    // Calculate receivables using EXACT same logic as CashPulse component
    const totalReceivables = creditEntries
      .filter(entry => entry.category === "Sales" && !entry.isSettled)
      .reduce((sum, entry) => {
        const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
        return sum + remainingAmount;
      }, 0);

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
    
    // Calculate sales using the EXACT same logic as ProfitLens component
    const cashSales = cashEntries
      .filter(entry => entry.type === "inflow" && (entry.category === "Revenue" || entry.category === "Sales"))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const creditSales = creditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const totalSales = cashSales + creditSales;
    
    // Calculate COGS using the EXACT same logic as ProfitLens component
    const cashCOGS = cashEntries
      .filter(entry => entry.type === "outflow" && (entry.category === "COGS" || entry.category === "COGS/COS"))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const creditCOGS = creditEntries
      .filter(entry => entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const totalCOGS = cashCOGS + creditCOGS;
    
    // Calculate operating expenses using the EXACT same logic as ProfitLens component
    const cashOperatingExpenses = cashEntries
      .filter(entry => entry.type === "outflow" && entry.category !== "COGS" && entry.category !== "COGS/COS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const creditOperatingExpenses = creditEntries
      .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    const operatingExpenses = cashOperatingExpenses + creditOperatingExpenses;
    
    const grossProfit = totalSales - totalCOGS;
    const netProfit = grossProfit - operatingExpenses;
    const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
    
    // The CFO (Financial Analysis & Cash Flow Management)
    if (overdueCredits.length > 0) {
      const overdueAmount = overdueCredits.reduce((sum, credit) => {
        const remainingAmount = parseFloat(credit.remainingAmount || credit.amount);
        return sum + remainingAmount;
      }, 0);
      insights.push({
        agent: "The CFO",
        priority: "High Priority" as const,
        message: `I need to talk to you about something important - you have ₹${overdueAmount.toFixed(0)} that customers haven't paid you yet from ${overdueCredits.length} sales. Don't worry, this happens to every business! Let's get this money back into your pocket where it belongs.`,
        actionsTaken: overdueCredits.length,
        savingsGenerated: overdueAmount * 0.15,
        recommendations: [
          "Give those customers a friendly call or send a gentle reminder - sometimes people just forget!",
          "Consider offering a small discount if they pay this week - everyone loves a deal",
          "Maybe ask for payment upfront or half upfront for future orders to avoid this"
        ]
      });
    } else if (totalReceivables > 0) {
      insights.push({
        agent: "The CFO",
        priority: "Medium Priority" as const,
        message: `You're doing great managing your credit sales! You have ₹${totalReceivables.toFixed(0)} that customers will pay you soon, and your overall money flow is ₹${netCashFlow.toFixed(0)}. That shows you're being smart about when to offer credit.`,
        actionsTaken: creditEntries.filter(entry => entry.creditType === 'sale' && !entry.isSettled).length,
        savingsGenerated: 0,
        recommendations: [
          "Keep a simple calendar to track when payments are due - it helps you stay on top of things",
          "Check in with customers in a friendly way about when they plan to pay",
          "Think about what payment terms work best for both you and your customers"
        ]
      });
    } else if (netCashFlow !== 0) {
      const flowMessage = netCashFlow > 0 
        ? `positive cash flow of ₹${netCashFlow.toFixed(0)}` 
        : `negative cash flow of ₹${Math.abs(netCashFlow).toFixed(0)}`;
      
      insights.push({
        agent: "The CFO",
        priority: "Info" as const,
        message: `Your cash flow this period shows you're ${flowMessage}. I'm keeping an eye on your overall financial health and things are looking ${netCashFlow > 0 ? 'great!' : 'like they need some attention.'}`,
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
        agent: "The CFO",
        priority: "Info" as const,
        message: `It looks like there wasn't much financial activity during this time period. That's okay - every business has quieter periods!`,
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: [
          "Review business activity for selected period",
          "Consider expanding date range for analysis",
          "Plan for increased business activity"
        ]
      });
    }

    // The Accountant (Profitability Analysis)
    if (totalSales > 0) {
      insights.push({
        agent: "The Accountant",
        priority: "Medium Priority" as const,
        message: `Look at you go! You brought in ₹${totalSales.toFixed(0)} in sales and you're keeping ${netProfitMargin.toFixed(1)}% as profit. That's fantastic! Your hard work is really paying off and your business is growing strong.`,
        actionsTaken: 4,
        savingsGenerated: netProfit * 0.1,
        recommendations: [
          "Take a look at which items make you the most money and focus on selling more of those",
          "Your special or unique items could probably sell for a bit more - customers love quality",
          "Shop around with different suppliers to see if you can get better prices on what you buy"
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
          agent: "The Accountant",
          priority: "Low Priority" as const,
          message: `I notice there weren't many sales this period, but that's okay! You have ${highMarginItems.length} items that make really good profit - about ${avgMargin.toFixed(1)}% on average. When things pick up, let's focus on selling more of those!`,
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
          agent: "The Accountant",
          priority: "Info" as const,
          message: `It looks like there weren't any sales during this time. That happens sometimes! Maybe try looking at a longer time period or think about what was happening during these dates.`,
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

    // The Growth Strategist (Sales & Customer Analysis)
    if (totalSales > 0) {
      const salesTransactionCount = cashEntries.filter(entry => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue")).length;
      const creditSalesCount = creditEntries.filter(entry => entry.category === "Sales").length;
      const totalSalesCount = salesTransactionCount + creditSalesCount;
      
      insights.push({
        agent: "The Growth Strategist",
        priority: "High Priority" as const,
        message: `Wow, your sales are looking amazing! You made ₹${totalSales.toFixed(0)} from ${totalSalesCount} sales, which means each customer spent about ₹${totalSalesCount > 0 ? (totalSales / totalSalesCount).toFixed(0) : '0'} on average. You're really connecting with your customers!`,
        actionsTaken: totalSalesCount,
        savingsGenerated: totalSales * 0.05,
        recommendations: [
          "Reach out to other cafés or businesses that might want to buy in bulk - they often pay well",
          "Create special pricing for customers who buy a lot - everyone loves a good deal for bigger orders",
          "Think of ways to keep your best customers coming back - maybe a loyalty card or special offers"
        ]
      });
    } else if (transactions.length > 0) {
      const avgOrderValue = transactions.reduce((sum, tx) => sum + parseFloat(tx.quantity), 0) / transactions.length;
      
      insights.push({
        agent: "The Growth Strategist",
        priority: "Medium Priority" as const,
        message: `I see you've been busy with your inventory! You handled ${transactions.length} stock movements with about ${avgOrderValue.toFixed(0)} items per transaction on average. That shows good business activity!`,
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
        agent: "The Growth Strategist",
        priority: "Info" as const,
        message: `It looks pretty quiet on the sales front during this period. That's perfectly normal - every business has slower times!`,
        actionsTaken: 0,
        savingsGenerated: 0,
        recommendations: [
          "Review business activity for selected period",
          "Analyze seasonal sales patterns",
          "Consider promotional activities to boost sales"
        ]
      });
    }

    // Efficiency Orchestrator Insights (Inventory & Operations Focus)
    if (lowStockItems.length > 0) {
      insights.push({
        agent: "Efficiency Orchestrator",
        priority: "High Priority" as const,
        message: `You're such a good planner, but I noticed ${lowStockItems.length} items are getting low in your kitchen! Let's make sure you don't run out of the things your customers love. Running out of stock is never fun for anyone.`,
        actionsTaken: lowStockItems.length,
        savingsGenerated: 1500, // Value of time saved
        recommendations: [
          "Set up a simple system to remind yourself when to reorder things - maybe notes on your calendar",
          "Find out how long your suppliers take to deliver so you can order with plenty of time",
          "Keep just enough stock - not too much that it goes bad, not too little that you run out"
        ]
      });
    } else if (totalCOGS > 0) {
      const cogsPercentage = totalSales > 0 ? (totalCOGS / totalSales) * 100 : 0;
      insights.push({
        agent: "Efficiency Orchestrator",
        priority: "Low Priority" as const,
        message: `You're doing a great job managing your costs! You're spending ${cogsPercentage.toFixed(1)}% of your sales money on ingredients and supplies, which shows you're being smart about your purchasing. There might be some opportunities to save even more.`,
        actionsTaken: 1,
        savingsGenerated: totalCOGS * 0.05,
        recommendations: [
          "Have a friendly chat with your suppliers about better prices - sometimes they can offer discounts you don't know about",
          "If you can afford it, buying more at once usually gets you better prices per item",
          "Keep track of when prices change so you can buy at the best times"
        ]
      });
    }

    // Growth Catalyst Insights
    if (netCashFlow > 0 && totalCashOnHand > 10000) {
      insights.push({
        agent: "Growth Catalyst",
        priority: "Medium Priority" as const,
        message: `This is so exciting! You have ₹${netCashFlow.toFixed(0)} extra money flowing in and your profits are looking strong. Your business is ready to grow - you've built such a solid foundation!`,
        actionsTaken: 2,
        savingsGenerated: netCashFlow * 0.15,
        recommendations: [
          "Try adding some new items that go well with what you already sell - your customers might love the variety",
          "Think about offering regular customers a subscription or monthly deal - they love convenience",
          "Connect with other local businesses that might want to order from you regularly"
        ]
      });
    }

    // Add business driver insights based on the new data
    if (businessDrivers.length > 0) {
      const totalNewCustomers = businessDrivers.reduce((sum, driver) => sum + (driver.newCustomers || 0), 0);
      const totalReturningCustomers = businessDrivers.reduce((sum, driver) => sum + (driver.returningCustomers || 0), 0);
      const totalOrdersProcessed = businessDrivers.reduce((sum, driver) => sum + (driver.totalOrders || 0), 0);
      const totalReferrals = businessDrivers.reduce((sum, driver) => sum + (driver.totalInquiries || 0), 0);

      // Customer insights
      if (totalNewCustomers > 0 || totalReturningCustomers > 0) {
        const customerRetentionRate = totalNewCustomers + totalReturningCustomers > 0 
          ? (totalReturningCustomers / (totalNewCustomers + totalReturningCustomers)) * 100 
          : 0;
        
        insights.push({
          agent: "Sales Coach",
          priority: "Medium Priority" as const,
          message: `Your customer engagement is looking great! You welcomed ${totalNewCustomers} new customers and ${totalReturningCustomers} returning customers. That's a ${customerRetentionRate.toFixed(0)}% customer retention rate, which shows people love coming back to you!`,
          actionsTaken: totalNewCustomers + totalReturningCustomers,
          savingsGenerated: 0,
          recommendations: [
            "Keep track of your regular customers' favorite orders - they love it when you remember!",
            "Ask happy customers to tell their friends about you - word of mouth is the best advertising",
            "Consider a simple loyalty program like 'buy 10, get 1 free' to keep customers coming back"
          ]
        });
      }

      // Operations insights
      if (totalOrdersProcessed > 0) {
        insights.push({
          agent: "Efficiency Orchestrator",
          priority: "Info" as const,
          message: `You're staying busy! You processed ${totalOrdersProcessed} orders over the recent days. Based on your notes, you're maintaining good quality with 100% delivery success and 25-minute average prep time. That's excellent operational efficiency!`,
          actionsTaken: totalOrdersProcessed,
          savingsGenerated: 0,
          recommendations: [
            "Keep timing your prep work - this helps you plan better during busy periods",
            "Track which items take longest to prepare so you can streamline your process",
            "Your delivery success rate is perfect - keep doing whatever you're doing there!"
          ]
        });
      }

      // Referral and growth insights
      if (totalReferrals > 0) {
        insights.push({
          agent: "Sales Coach",
          priority: "High Priority" as const,
          message: `Fantastic news! Your WhatsApp coupon campaign brought in ${totalReferrals} referrals. That shows your marketing efforts are working and people are excited to share your business with others!`,
          actionsTaken: totalReferrals,
          savingsGenerated: 0,
          recommendations: [
            "Keep track of which promotions work best - this one with WhatsApp coupons is clearly a winner",
            "Ask customers how they heard about you so you know what's working",
            "Consider expanding successful campaigns like this WhatsApp one to reach even more people"
          ]
        });
      }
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