import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface FourAgentsBusinessData {
  cashEntries: any[];
  creditEntries: any[];
  inventoryItems: any[];
  transactions: any[];
  businessDrivers: any[];
  dateRange: { start: Date; end: Date };
}

export interface AgentInsight {
  id: string;
  agentId: string;
  agentName: string;
  title: string;
  message: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  type: 'concern' | 'insight' | 'notification';
  actionable: boolean;
  quickActions: string[];
  recommendations: string[];
  confidence: number;
  timestamp: string;
  dataPoints: string[];
  source: string;
}

const FOUR_AGENTS = [
  {
    id: "cash-flow-guardian",
    name: "Cash Flow Guardian",
    emoji: "💰",
    description: "Your dedicated financial advisor, watching over your money like a hawk",
    primarySource: "Cash Pulse",
    color: "from-green-400 to-emerald-500"
  },
  {
    id: "profit-maximizer",
    name: "Profit Maximizer",
    emoji: "📈",
    description: "Your supportive business coach, always looking for ways to boost your earnings",
    primarySource: "Profit Lens, Business Drivers",
    color: "from-blue-400 to-cyan-500"
  },
  {
    id: "sales-coach",
    name: "Sales Coach",
    emoji: "🚀",
    description: "Your encouraging sales mentor, helping you nurture customer relationships",
    primarySource: "Business Drivers, Profit Lens",
    color: "from-purple-400 to-pink-500"
  },
  {
    id: "efficiency-orchestrator",
    name: "Efficiency Orchestrator",
    emoji: "⚡",
    description: "Your thoughtful operations specialist, guiding you to smoother processes",
    primarySource: "Stock Tracker, Business Drivers",
    color: "from-orange-400 to-red-500"
  }
];

class FourAgentsAnalyzer {
  
  async generateInsights(data: FourAgentsBusinessData): Promise<AgentInsight[]> {
    try {
      const businessMetrics = this.analyzeBusinessMetrics(data);
      const insights: AgentInsight[] = [];

      // Generate insights for each agent with parental communication style
      insights.push(this.generateCashFlowGuardianInsight(businessMetrics));
      insights.push(this.generateProfitMaximizerInsight(businessMetrics));
      insights.push(this.generateSalesCoachInsight(businessMetrics));
      insights.push(this.generateEfficiencyOrchestratorInsight(businessMetrics));

      console.log(`Four Agents System generated ${insights.length} parental-style insights`);
      return insights;

    } catch (error) {
      console.error("Four Agents System error:", error);
      return this.generateFallbackInsights(data);
    }
  }

  private analyzeBusinessMetrics(data: FourAgentsBusinessData) {
    const { cashEntries, creditEntries, inventoryItems } = data;

    // Cash Flow Guardian Metrics
    const cashInflow = cashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const cashOutflow = cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);
    
    const netCashFlow = cashInflow - cashOutflow;
    
    const pendingCollections = creditEntries
      .filter(entry => entry.creditType === 'sale' && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat((entry.remainingAmount || entry.amount).toString()), 0);
    
    const pendingBills = creditEntries
      .filter(entry => entry.creditType === 'purchase' && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat((entry.remainingAmount || entry.amount).toString()), 0);

    // Profit Maximizer Metrics
    const salesEntries = cashEntries.filter(entry => entry.category === 'Sales' && entry.type === 'inflow');
    const totalSales = salesEntries.reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const cogsEntries = cashEntries.filter(entry => entry.category === 'COGS' && entry.type === 'outflow');
    const totalCOGS = cogsEntries.reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);
    
    const grossProfit = totalSales - totalCOGS;
    const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

    // Sales Coach Metrics
    const salesCount = salesEntries.length;
    const avgSaleValue = salesCount > 0 ? totalSales / salesCount : 0;
    
    // Efficiency Orchestrator Metrics
    const lowStockItems = inventoryItems.filter(item => {
      const current = parseFloat(item.currentStock?.toString() || '0');
      const min = parseFloat(item.minStock?.toString() || '0');
      return current <= min && min > 0;
    });

    const totalInventoryValue = inventoryItems.reduce((sum, item) => {
      const price = parseFloat(item.sellingPrice?.toString() || '0');
      const qty = parseFloat(item.currentStock?.toString() || '0');
      return sum + (price * qty);
    }, 0);

    return {
      cashFlow: {
        inflow: cashInflow,
        outflow: cashOutflow,
        netFlow: netCashFlow,
        pendingCollections,
        pendingBills
      },
      profit: {
        totalSales,
        totalCOGS,
        grossProfit,
        profitMargin
      },
      sales: {
        salesCount,
        avgSaleValue,
        totalSales
      },
      efficiency: {
        lowStockCount: lowStockItems.length,
        totalInventoryValue,
        lowStockItems: lowStockItems.map(item => item.name).slice(0, 3)
      }
    };
  }

  private generateCashFlowGuardianInsight(metrics: any): AgentInsight {
    const { cashFlow } = metrics;
    const { netFlow, inflow, outflow, pendingCollections, pendingBills } = cashFlow;

    let message = "";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let type: 'concern' | 'insight' | 'notification' = 'insight';

    if (netFlow > 10000) {
      message = `Oh sweetheart! You received ₹${inflow.toLocaleString()} and I'm so proud of how you're managing your money! Your balance looks healthy with ₹${netFlow.toLocaleString()} positive flow.`;
      if (pendingCollections > 0) {
        message += ` You still have ₹${pendingCollections.toLocaleString()} in pending collections - give those customers a friendly call, dear!`;
      }
      priority = 'Low';
      type = 'notification';
    } else if (netFlow < -5000) {
      message = `My precious, your cash flow needs attention. You spent ₹${outflow.toLocaleString()} more than you received. But don't worry - I'm here to help you!`;
      if (pendingCollections > 0) {
        message += ` The good news is you have ₹${pendingCollections.toLocaleString()} in pending collections. Let's work together to collect these, sweetheart.`;
      }
      priority = 'High';
      type = 'concern';
    } else {
      message = `You're doing okay, dear! Your cash flow shows ₹${Math.abs(netFlow).toLocaleString()} ${netFlow < 0 ? 'outflow' : 'inflow'} this period.`;
      if (pendingBills > 0) {
        message += ` Remember you have ₹${pendingBills.toLocaleString()} in bills to pay - let's plan for these, sweetheart.`;
      }
    }

    return {
      id: `cash-flow-guardian-${Date.now()}`,
      agentId: "cash-flow-guardian",
      agentName: "Cash Flow Guardian",
      title: "Your Money Health Check 💰",
      message,
      priority,
      type,
      actionable: true,
      quickActions: pendingCollections > 0 ? ["Call customers", "Send reminders"] : ["Review expenses", "Plan payments"],
      recommendations: [
        pendingCollections > 0 ? "Follow up on pending collections" : "Monitor daily cash position",
        pendingBills > 0 ? "Plan upcoming bill payments" : "Maintain positive cash flow"
      ],
      confidence: 95,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Cash Inflow: ₹${inflow.toLocaleString()}`,
        `Cash Outflow: ₹${outflow.toLocaleString()}`,
        `Net Flow: ₹${netFlow.toLocaleString()}`,
        `Pending Collections: ₹${pendingCollections.toLocaleString()}`
      ],
      source: "Cash Pulse"
    };
  }

  private generateProfitMaximizerInsight(metrics: any): AgentInsight {
    const { profit } = metrics;
    const { totalSales, grossProfit, profitMargin } = profit;

    let message = "";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let type: 'concern' | 'insight' | 'notification' = 'insight';

    if (profitMargin > 50) {
      message = `Oh my goodness, sweetheart! You achieved ₹${grossProfit.toLocaleString()} net profit with ${profitMargin.toFixed(1)}% margin - I'm absolutely thrilled for you, dear! You're running such a profitable business!`;
      priority = 'Low';
      type = 'notification';
    } else if (profitMargin > 20) {
      message = `I'm so proud of you, dear! Your profit margin of ${profitMargin.toFixed(1)}% is really good. You made ₹${grossProfit.toLocaleString()} profit from ₹${totalSales.toLocaleString()} in sales.`;
      priority = 'Low';
      type = 'notification';
    } else if (profitMargin > 0) {
      message = `You're making progress, sweetheart! Your ${profitMargin.toFixed(1)}% profit margin shows ₹${grossProfit.toLocaleString()} profit. Let's work together to improve this even more!`;
      priority = 'Medium';
    } else {
      message = `My dear, let's look at your costs together. Your expenses are higher than sales right now, but I know we can turn this around! You're capable of so much more.`;
      priority = 'High';
      type = 'concern';
    }

    return {
      id: `profit-maximizer-${Date.now()}`,
      agentId: "profit-maximizer",
      agentName: "Profit Maximizer",
      title: "Your Profit Success Story 📈",
      message,
      priority,
      type,
      actionable: true,
      quickActions: profitMargin < 20 ? ["Review costs", "Increase prices"] : ["Scale operations", "Optimize further"],
      recommendations: [
        profitMargin < 20 ? "Identify high-margin products" : "Focus on best-performing items",
        "Monitor cost trends regularly"
      ],
      confidence: 90,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Total Sales: ₹${totalSales.toLocaleString()}`,
        `Gross Profit: ₹${grossProfit.toLocaleString()}`,
        `Profit Margin: ${profitMargin.toFixed(1)}%`
      ],
      source: "Profit Lens"
    };
  }

  private generateSalesCoachInsight(metrics: any): AgentInsight {
    const { sales } = metrics;
    const { salesCount, avgSaleValue, totalSales } = sales;

    let message = "";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let type: 'concern' | 'insight' | 'notification' = 'insight';

    if (totalSales > 50000) {
      message = `I'm so incredibly proud of you! Look at you making ₹${totalSales.toLocaleString()} in total sales with ${salesCount} transactions - that's amazing, sweetheart! Your average sale of ₹${avgSaleValue.toLocaleString()} shows you're building great customer relationships.`;
      priority = 'Low';
      type = 'notification';
    } else if (totalSales > 10000) {
      message = `You're doing wonderfully, dear! ₹${totalSales.toLocaleString()} in sales from ${salesCount} customers is solid progress. I love seeing your business grow!`;
      priority = 'Low';
      type = 'notification';
    } else if (salesCount > 0) {
      message = `Every sale counts, my precious! You made ${salesCount} sales totaling ₹${totalSales.toLocaleString()}. Let's work together to connect with more customers - you have so much to offer!`;
      priority = 'Medium';
    } else {
      message = `Don't worry, sweetheart - every business has quiet periods. Let's focus on reaching out to customers and showcasing what makes your business special!`;
      priority = 'High';
      type = 'concern';
    }

    return {
      id: `sales-coach-${Date.now()}`,
      agentId: "sales-coach",
      agentName: "Sales Coach",
      title: "Your Sales Journey 🚀",
      message,
      priority,
      type,
      actionable: true,
      quickActions: salesCount < 5 ? ["Contact prospects", "Run promotion"] : ["Thank customers", "Ask for referrals"],
      recommendations: [
        salesCount > 0 ? "Follow up with recent customers" : "Create customer outreach plan",
        "Track your best-selling products"
      ],
      confidence: 85,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Total Sales: ₹${totalSales.toLocaleString()}`,
        `Number of Sales: ${salesCount}`,
        `Average Sale: ₹${avgSaleValue.toLocaleString()}`
      ],
      source: "Business Drivers"
    };
  }

  private generateEfficiencyOrchestratorInsight(metrics: any): AgentInsight {
    const { efficiency } = metrics;
    const { lowStockCount, totalInventoryValue, lowStockItems } = efficiency;

    let message = "";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let type: 'concern' | 'insight' | 'notification' = 'insight';

    if (lowStockCount === 0) {
      message = `I'm so proud of how organized you are, dear! Your inventory worth ₹${totalInventoryValue.toLocaleString()} is well-stocked and managed beautifully. You're such a thoughtful business owner!`;
      priority = 'Low';
      type = 'notification';
    } else if (lowStockCount <= 2) {
      message = `You're managing things well, sweetheart! Just ${lowStockCount} items running low: ${lowStockItems.join(', ')}. A quick restock and you'll be all set!`;
      priority = 'Medium';
    } else {
      message = `My dear, ${lowStockCount} items need restocking: ${lowStockItems.join(', ')} and others. Let's create a restocking plan to keep your customers happy!`;
      priority = 'High';
      type = 'concern';
    }

    return {
      id: `efficiency-orchestrator-${Date.now()}`,
      agentId: "efficiency-orchestrator",
      agentName: "Efficiency Orchestrator",
      title: "Your Operations Update ⚡",
      message,
      priority,
      type,
      actionable: true,
      quickActions: lowStockCount > 0 ? ["Reorder stock", "Check suppliers"] : ["Monitor trends", "Optimize inventory"],
      recommendations: [
        lowStockCount > 0 ? "Prioritize restocking low items" : "Maintain current inventory levels",
        "Review fast-moving vs slow-moving items"
      ],
      confidence: 88,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Total Inventory Value: ₹${totalInventoryValue.toLocaleString()}`,
        `Low Stock Items: ${lowStockCount}`,
        `Items Needing Attention: ${lowStockItems.join(', ') || 'None'}`
      ],
      source: "Stock Tracker"
    };
  }

  private generateFallbackInsights(data: FourAgentsBusinessData): AgentInsight[] {
    return [
      {
        id: `fallback-cash-${Date.now()}`,
        agentId: "cash-flow-guardian",
        agentName: "Cash Flow Guardian",
        title: "Cash Flow Update 💰",
        message: "I'm here to help you watch over your money, sweetheart! Let me analyze your cash flow patterns.",
        priority: 'Medium',
        type: 'insight',
        actionable: true,
        quickActions: ["Review cash entries", "Check pending collections"],
        recommendations: ["Monitor daily cash position", "Plan upcoming payments"],
        confidence: 75,
        timestamp: new Date().toISOString(),
        dataPoints: [`${data.cashEntries.length} cash entries analyzed`],
        source: "Cash Pulse"
      }
    ];
  }
}

export const fourAgentsAnalyzer = new FourAgentsAnalyzer();