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
  source: string; // Which module this comes from (Cash Pulse, Stock Tracker, etc.)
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
  private analyzeBusinessMetrics(data: FourAgentsBusinessData) {
    const { cashEntries, creditEntries, inventoryItems, transactions, dateRange } = data;
    const now = new Date();
    const periodDescription = this.getPeriodDescription(dateRange);

    console.log(`Four Agents Analysis - Period: ${periodDescription}`);
    console.log(`Four Agents Analysis - Data received: ${cashEntries.length} cash entries, ${creditEntries.length} credit entries, ${transactions.length} transactions`);
    
    // Debug: Log latest sales entries to verify data freshness
    const latestSales = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && entry.category === "Sales")
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 3);
    console.log(`Four Agents Analysis - Latest sales entries:`, latestSales.map(e => `₹${e.amount} on ${e.date}`));

    // Cash Flow Analysis (for Cash Flow Guardian) - Using ONLY filtered data
    const totalInflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalOutflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0)
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const netCashFlow = totalInflow - totalOutflow;
    const cashFlowRatio = totalOutflow > 0 ? totalInflow / totalOutflow : totalInflow > 0 ? 10 : 1;

    console.log(`Four Agents Analysis - Cash Flow: Inflow ₹${totalInflow}, Outflow ₹${totalOutflow}, Net ₹${netCashFlow}`);

    // Receivables and Payables
    const totalReceivables = creditEntries
      .filter(entry => entry.category === 'Sales' && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingAmount || entry.amount), 0);
    
    const totalPayables = creditEntries
      .filter(entry => ['COGS', 'Operating Expenses', 'Assets', 'Others'].includes(entry.category) && !entry.isSettled)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingAmount || entry.amount), 0);

    // Profit Analysis (for Profit Maximizer)
    const cashSales = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const creditSales = creditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalSales = cashSales + creditSales;

    const cashCOGS = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0 && entry.category === "COGS")
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditCOGS = creditEntries
      .filter(entry => entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalCOGS = cashCOGS + creditCOGS;
    const grossProfit = totalSales - totalCOGS;
    const grossProfitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

    // Operating Expenses
    const cashOpEx = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0 && !["COGS", "Sales"].includes(entry.category))
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditOpEx = creditEntries
      .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalOpEx = cashOpEx + creditOpEx;
    const netProfit = grossProfit - totalOpEx;
    const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    // Sales Analysis (for Sales Coach)
    const salesTransactionCount = cashEntries.filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && entry.category === 'Sales').length;
    const creditSalesCount = creditEntries.filter(entry => entry.category === 'Sales').length;
    const totalSalesCount = salesTransactionCount + creditSalesCount;
    const avgOrderValue = totalSalesCount > 0 ? totalSales / totalSalesCount : 0;

    // Recent activity (last 7 days for trend analysis)
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentCashEntries = cashEntries.filter(entry => new Date(entry.date) >= last7Days);
    const recentSales = recentCashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && entry.category === 'Sales')
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);

    // Inventory Analysis (for Efficiency Orchestrator)
    const inventoryValue = inventoryItems
      .reduce((sum, item) => {
        const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
        const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
        return sum + (price * quantity);
      }, 0);

    const lowStockItems = inventoryItems.filter(item => {
      const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
      const minStock = parseFloat(item.minStockLevel?.toString() || '5');
      return quantity <= minStock;
    });

    const highValueItems = inventoryItems.filter(item => {
      const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
      return price > 1000;
    });

    return {
      // Cash Flow Guardian metrics
      netCashFlow,
      cashFlowRatio,
      totalReceivables,
      totalPayables,
      totalInflow,
      totalOutflow,
      
      // Profit Maximizer metrics
      totalSales,
      grossProfit,
      grossProfitMargin,
      netProfit,
      netProfitMargin,
      totalCOGS,
      totalOpEx,
      
      // Sales Coach metrics
      avgOrderValue,
      totalSalesCount,
      recentSales,
      
      // Efficiency Orchestrator metrics
      inventoryValue,
      lowStockItems,
      highValueItems,
      inventoryCount: inventoryItems.length,
      
      // General context
      periodDescription,
      now
    };
  }

  private getPeriodDescription(dateRange: { start: Date; end: Date }): string {
    const daysInPeriod = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
    return daysInPeriod <= 7 ? 'this week' : daysInPeriod <= 31 ? 'this month' : `the last ${daysInPeriod} days`;
  }

  private async generateCashFlowGuardianInsight(metrics: any): Promise<AgentInsight> {
    const { netCashFlow, cashFlowRatio, totalReceivables, totalPayables, periodDescription } = metrics;
    
    // Determine insight type based on thresholds
    let type: 'concern' | 'insight' | 'notification' = 'insight';
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
    
    if (netCashFlow < 5000 || cashFlowRatio < 1.2) {
      type = 'concern';
      priority = netCashFlow < 1000 ? 'Critical' : 'High';
    } else if (netCashFlow > 10000 && cashFlowRatio > 1.8) {
      type = 'notification';
      priority = 'Medium';
    }

    const prompt = this.createParentalPrompt(
      'Cash Flow Guardian',
      'dedicated financial advisor watching over money like a hawk',
      `Cash Flow Status for ${periodDescription}:
- Net Cash Flow: ₹${netCashFlow.toLocaleString()} (${netCashFlow >= 10000 ? 'Excellent' : netCashFlow >= 5000 ? 'Good' : 'Needs Attention'})
- Cash Flow Ratio: ${cashFlowRatio.toFixed(2)} (${cashFlowRatio > 1.8 ? 'Healthy' : cashFlowRatio > 1.2 ? 'Stable' : 'Tight'})
- Outstanding Receivables: ₹${totalReceivables.toLocaleString()}
- Pending Payables: ₹${totalPayables.toLocaleString()}`,
      type,
      'Cash Pulse data'
    );

    const message = await this.getAIResponse(prompt) || this.getFallbackMessage('Cash Flow Guardian', type, metrics);

    return {
      id: `cash-flow-guardian-${Date.now()}`,
      agentId: 'cash-flow-guardian',
      agentName: 'Cash Flow Guardian',
      title: 'Cash Flow Status Update',
      message,
      priority,
      type,
      actionable: true,
      quickActions: this.getCashFlowQuickActions(type, metrics),
      recommendations: this.getCashFlowRecommendations(metrics),
      confidence: 0.85,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Net Cash Flow: ₹${netCashFlow.toLocaleString()}`,
        `Cash Flow Ratio: ${cashFlowRatio.toFixed(2)}`,
        `Receivables: ₹${totalReceivables.toLocaleString()}`,
        `Payables: ₹${totalPayables.toLocaleString()}`
      ],
      source: 'Cash Pulse'
    };
  }

  private async generateProfitMaximizerInsight(metrics: any): Promise<AgentInsight> {
    const { totalSales, grossProfitMargin, netProfitMargin, totalCOGS, periodDescription } = metrics;
    
    let type: 'concern' | 'insight' | 'notification' = 'insight';
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
    
    if (grossProfitMargin < 30 || netProfitMargin < 10) {
      type = 'concern';
      priority = netProfitMargin < 5 ? 'Critical' : 'High';
    } else if (grossProfitMargin > 50 && netProfitMargin > 20) {
      type = 'notification';
      priority = 'Medium';
    }

    // FIXED: Use REAL margin data directly from Profit Lens calculations
    const realGrossMargin = metrics.grossProfitMargin || grossProfitMargin;
    const realNetMargin = metrics.netProfitMargin || netProfitMargin;
    const realGrossProfit = metrics.grossProfit || (totalSales - totalCOGS);
    const realNetProfit = metrics.netProfit || (totalSales - totalCOGS - (metrics.operatingExpenses || 0));

    const prompt = this.createParentalPrompt(
      'Profit Maximizer',
      'supportive business coach always looking for ways to boost earnings',
      `REAL Profitability Analysis for ${periodDescription} (from Profit Lens):
- Total Sales: ₹${totalSales.toLocaleString()}
- Gross Profit: ₹${realGrossProfit.toLocaleString()}
- Net Profit: ₹${realNetProfit.toLocaleString()}
- Gross Profit Margin: ${realGrossMargin.toFixed(1)}% (${realGrossMargin > 50 ? 'Excellent' : realGrossMargin > 30 ? 'Good' : 'Needs Improvement'})
- Net Profit Margin: ${realNetMargin.toFixed(1)}% (${realNetMargin > 20 ? 'Excellent' : realNetMargin > 10 ? 'Good' : 'Needs Improvement'})
- Cost of Goods Sold: ₹${totalCOGS.toLocaleString()}
- Operating Expenses: ₹${(metrics.operatingExpenses || 0).toLocaleString()}`,
      type,
      'Real Profit Lens calculations with accurate P&L data'
    );

    const message = await this.getAIResponse(prompt) || this.getFallbackMessage('Profit Maximizer', type, metrics);

    return {
      id: `profit-maximizer-${Date.now()}`,
      agentId: 'profit-maximizer',
      agentName: 'Profit Maximizer',
      title: 'Profitability Analysis',
      message,
      priority,
      type,
      actionable: true,
      quickActions: this.getProfitQuickActions(type, metrics),
      recommendations: this.getProfitRecommendations(metrics),
      confidence: 0.85,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Total Sales: ₹${totalSales.toLocaleString()}`,
        `Gross Margin: ${grossProfitMargin.toFixed(1)}%`,
        `Net Margin: ${netProfitMargin.toFixed(1)}%`,
        `COGS: ₹${totalCOGS.toLocaleString()}`
      ],
      source: 'Profit Lens, Business Drivers'
    };
  }

  private async generateSalesCoachInsight(metrics: any): Promise<AgentInsight> {
    const { totalSales, avgOrderValue, totalSalesCount, recentSales, periodDescription } = metrics;
    
    let type: 'concern' | 'insight' | 'notification' = 'insight';
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
    
    const recentSalesRatio = totalSales > 0 ? recentSales / totalSales : 0;
    
    if (avgOrderValue < 1000 || recentSalesRatio < 0.1) {
      type = 'concern';
      priority = 'High';
    } else if (avgOrderValue > 2000 && recentSalesRatio > 0.3) {
      type = 'notification';
      priority = 'Medium';
    }

    const prompt = this.createParentalPrompt(
      'Sales Coach',
      'encouraging sales mentor helping nurture customer relationships',
      `Sales Performance for ${periodDescription}:
- Total Sales: ₹${totalSales.toLocaleString()}
- Average Order Value: ₹${avgOrderValue.toFixed(0)} (${avgOrderValue > 2000 ? 'Excellent' : avgOrderValue > 1000 ? 'Good' : 'Needs Improvement'})
- Total Transactions: ${totalSalesCount}
- Recent Sales Activity: ₹${recentSales.toLocaleString()} in last 7 days (${recentSalesRatio > 0.3 ? 'Strong' : recentSalesRatio > 0.1 ? 'Moderate' : 'Low'} momentum)`,
      type,
      'Business Drivers and Profit Lens data'
    );

    const message = await this.getAIResponse(prompt) || this.getFallbackMessage('Sales Coach', type, metrics);

    return {
      id: `sales-coach-${Date.now()}`,
      agentId: 'sales-coach',
      agentName: 'Sales Coach',
      title: 'Sales Performance Review',
      message,
      priority,
      type,
      actionable: true,
      quickActions: this.getSalesQuickActions(type, metrics),
      recommendations: this.getSalesRecommendations(metrics),
      confidence: 0.85,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Total Sales: ₹${totalSales.toLocaleString()}`,
        `Avg Order Value: ₹${avgOrderValue.toFixed(0)}`,
        `Transactions: ${totalSalesCount}`,
        `Recent Activity: ₹${recentSales.toLocaleString()}`
      ],
      source: 'Business Drivers, Profit Lens'
    };
  }

  private async generateEfficiencyOrchestratorInsight(metrics: any): Promise<AgentInsight> {
    const { inventoryValue, lowStockItems, inventoryCount, totalOpEx, periodDescription } = metrics;
    
    let type: 'concern' | 'insight' | 'notification' = 'insight';
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
    
    if (lowStockItems.length > 3 || totalOpEx > inventoryValue * 0.8) {
      type = 'concern';
      priority = lowStockItems.length > 5 ? 'High' : 'Medium';
    } else if (lowStockItems.length === 0 && totalOpEx < inventoryValue * 0.2) {
      type = 'notification';
      priority = 'Medium';
    }

    const prompt = this.createParentalPrompt(
      'Efficiency Orchestrator',
      'thoughtful operations specialist guiding to smoother processes',
      `Operations Status for ${periodDescription}:
- Inventory Value: ₹${inventoryValue.toLocaleString()} across ${inventoryCount} items
- Low Stock Alerts: ${lowStockItems.length} items need reordering (${lowStockItems.length === 0 ? 'Excellent stock management' : lowStockItems.length <= 3 ? 'Manageable' : 'Needs immediate attention'})
- Operating Expenses: ₹${totalOpEx.toLocaleString()}
- Inventory Health: ${lowStockItems.length === 0 ? 'Perfectly balanced' : 'Some items need attention'}`,
      type,
      'Stock Tracker and Business Drivers data'
    );

    const message = await this.getAIResponse(prompt) || this.getFallbackMessage('Efficiency Orchestrator', type, metrics);

    return {
      id: `efficiency-orchestrator-${Date.now()}`,
      agentId: 'efficiency-orchestrator',
      agentName: 'Efficiency Orchestrator',
      title: 'Operations Efficiency Review',
      message,
      priority,
      type,
      actionable: true,
      quickActions: this.getEfficiencyQuickActions(type, metrics),
      recommendations: this.getEfficiencyRecommendations(metrics),
      confidence: 0.85,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Inventory Value: ₹${inventoryValue.toLocaleString()}`,
        `Items Count: ${inventoryCount}`,
        `Low Stock: ${lowStockItems.length} items`,
        `Operating Expenses: ₹${totalOpEx.toLocaleString()}`
      ],
      source: 'Stock Tracker, Business Drivers'
    };
  }

  private createParentalPrompt(agentName: string, roleDescription: string, context: string, type: string, source: string): string {
    const typeInstructions = {
      'concern': 'Provide gentle, caring alerts about issues that need attention. Be supportive but clear about concerns.',
      'notification': 'Celebrate achievements and positive metrics with genuine parental pride and encouragement.',
      'insight': 'Give strategic, CFO-level advice and specific recommendations for improvement.'
    };

    return `You are the ${agentName}, a ${roleDescription}. Speak like a caring, proud parent.

CURRENT BUSINESS CONTEXT:
${context}

DATA SOURCE: ${source}

TASK: ${typeInstructions[type as keyof typeof typeInstructions]}

PARENTAL TONE REQUIREMENTS:
1. Use caring terms like "sweetheart", "dear", "my precious", "honey"
2. Be specific with the exact numbers from the context above
3. Express genuine parental pride for achievements or gentle concern for issues
4. Keep to 2-3 sentences maximum
5. Be encouraging while being specific about the metrics
6. ${type === 'concern' ? 'Focus on what needs attention with gentle guidance' : ''}
7. ${type === 'notification' ? 'Celebrate the achievement with genuine pride and encouragement' : ''}
8. ${type === 'insight' ? 'Provide specific, actionable CFO-level recommendations' : ''}

Write a warm, parent-like message about their business situation:`;
  }

  private async getAIResponse(prompt: string): Promise<string | null> {
    try {
      if (!process.env.OPENAI_API_KEY) return null;

      // Add timestamp to ensure fresh responses and prevent caching
      const timestamp = new Date().toISOString();
      const enhancedPrompt = `${prompt}\n\nTIMESTAMP: ${timestamp} - Generate a unique response that incorporates the LATEST business data. This is NOT a repeat request.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a warm, caring AI business advisor who speaks like a proud parent. Use terms like "sweetheart", "dear", "my precious". Be specific with numbers and provide encouraging, actionable advice. Always generate unique, fresh responses that reflect the current business data.'
          },
          {
            role: 'user',
            content: enhancedPrompt
          }
        ],
        max_tokens: 200,
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content || null;
    } catch (error) {
      console.error('OpenAI API error:', error);
      return null;
    }
  }

  private getFallbackMessage(agentName: string, type: string, metrics: any): string {
    const messages = {
      'Cash Flow Guardian': {
        concern: `Dear, I'm keeping a close eye on your cash flow. With ₹${metrics.netCashFlow?.toLocaleString() || '0'} net cash flow, we should focus on managing our payments carefully, sweetheart.`,
        notification: `My precious, your cash flow of ₹${metrics.netCashFlow?.toLocaleString() || '0'} is looking wonderful! I'm so proud of how you're managing your money.`,
        insight: `Sweetheart, with ₹${metrics.netCashFlow?.toLocaleString() || '0'} in cash flow, let's think about optimizing our receivables and payment timing for even better results.`
      },
      'Profit Maximizer': {
        concern: `Honey, your profit margin of ${metrics.netProfitMargin?.toFixed(1) || '0'}% needs some attention. Let's work together to improve your profitability, dear.`,
        notification: `Oh my dear, ${metrics.netProfitMargin?.toFixed(1) || '0'}% profit margin is fantastic! You're doing such a wonderful job managing your business.`,
        insight: `Sweetheart, with ${metrics.netProfitMargin?.toFixed(1) || '0'}% margins, there are opportunities to optimize your pricing and costs for even better profits.`
      },
      'Sales Coach': {
        concern: `Dear, your average order value of ₹${metrics.avgOrderValue?.toFixed(0) || '0'} could use some improvement. Let's explore ways to increase customer spending, sweetheart.`,
        notification: `My precious, ₹${metrics.avgOrderValue?.toFixed(0) || '0'} average order value is excellent! Your customers really value what you offer.`,
        insight: `Honey, with ₹${metrics.totalSales?.toLocaleString() || '0'} in sales, let's focus on nurturing customer relationships and exploring upselling opportunities.`
      },
      'Efficiency Orchestrator': {
        concern: `Sweetheart, you have ${metrics.lowStockItems?.length || 0} items running low. Let's make sure we reorder soon to keep your operations smooth, dear.`,
        notification: `My dear, your inventory management is absolutely splendid! Everything is beautifully balanced and running like a dream.`,
        insight: `Honey, with ₹${metrics.inventoryValue?.toLocaleString() || '0'} in inventory, let's optimize your stock levels and operational efficiency for better results.`
      }
    };

    return messages[agentName as keyof typeof messages]?.[type as keyof typeof messages[keyof typeof messages]] || `Dear, I'm analyzing your business data and will provide insights soon, sweetheart.`;
  }

  private getCashFlowQuickActions(type: string, metrics: any): string[] {
    if (type === 'concern') {
      return ['View Cash Pulse', 'Review Receivables', 'Check Upcoming Bills'];
    } else if (type === 'notification') {
      return ['View Cash Pulse', 'Plan Investments', 'Review Growth Options'];
    }
    return ['View Cash Pulse', 'Optimize Collections', 'Review Cash Strategy'];
  }

  private getProfitQuickActions(type: string, metrics: any): string[] {
    if (type === 'concern') {
      return ['View Profit Lens', 'Review Costs', 'Analyze Pricing'];
    } else if (type === 'notification') {
      return ['View Profit Lens', 'Explore Expansion', 'Optimize High Performers'];
    }
    return ['View Profit Lens', 'Review Margins', 'Cost Analysis'];
  }

  private getSalesQuickActions(type: string, metrics: any): string[] {
    if (type === 'concern') {
      return ['View Business Drivers', 'Review Lead Pipeline', 'Customer Follow-up'];
    } else if (type === 'notification') {
      return ['View Business Drivers', 'Expand Successful Channels', 'Customer Retention'];
    }
    return ['View Business Drivers', 'Sales Analysis', 'Customer Strategy'];
  }

  private getEfficiencyQuickActions(type: string, metrics: any): string[] {
    if (type === 'concern') {
      return ['View Stock Tracker', 'Reorder Items', 'Review Expenses'];
    } else if (type === 'notification') {
      return ['View Stock Tracker', 'Optimize Processes', 'Plan Efficiency Gains'];
    }
    return ['View Stock Tracker', 'Inventory Analysis', 'Process Review'];
  }

  private getCashFlowRecommendations(metrics: any): string[] {
    const recs = [];
    if (metrics.totalReceivables > metrics.netCashFlow * 0.3) {
      recs.push('Follow up on outstanding receivables to improve cash flow');
    }
    if (metrics.cashFlowRatio < 1.5) {
      recs.push('Consider delaying non-essential expenses to preserve cash');
    }
    recs.push('Monitor daily cash flow trends for better planning');
    return recs.slice(0, 3);
  }

  private getProfitRecommendations(metrics: any): string[] {
    const recs = [];
    if (metrics.grossProfitMargin < 40) {
      recs.push('Review pricing strategy and cost structure for better margins');
    }
    if (metrics.totalOpEx > metrics.grossProfit * 0.7) {
      recs.push('Analyze operating expenses for potential cost savings');
    }
    recs.push('Focus on promoting high-margin products and services');
    return recs.slice(0, 3);
  }

  private getSalesRecommendations(metrics: any): string[] {
    const recs = [];
    if (metrics.avgOrderValue < 1500) {
      recs.push('Explore upselling and cross-selling opportunities');
    }
    if (metrics.recentSales < metrics.totalSales * 0.2) {
      recs.push('Implement customer re-engagement campaigns');
    }
    recs.push('Analyze customer buying patterns for better targeting');
    return recs.slice(0, 3);
  }

  private getEfficiencyRecommendations(metrics: any): string[] {
    const recs = [];
    if (metrics.lowStockItems.length > 0) {
      recs.push(`Reorder ${metrics.lowStockItems.length} low stock items immediately`);
    }
    if (metrics.inventoryValue > 0) {
      recs.push('Implement just-in-time ordering for better cash flow');
    }
    recs.push('Review operational processes for efficiency improvements');
    return recs.slice(0, 3);
  }

  async generateAllFourAgentsInsights(businessData: FourAgentsBusinessData): Promise<AgentInsight[]> {
    const metrics = this.analyzeBusinessMetrics(businessData);
    
    const insights = await Promise.all([
      this.generateCashFlowGuardianInsight(metrics),
      this.generateProfitMaximizerInsight(metrics),
      this.generateSalesCoachInsight(metrics),
      this.generateEfficiencyOrchestratorInsight(metrics)
    ]);

    return insights.filter(insight => insight !== null);
  }
}

export const fourAgentsAnalyzer = new FourAgentsAnalyzer();