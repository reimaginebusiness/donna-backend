import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface BusinessData {
  cashEntries: any[];
  creditEntries: any[];
  inventoryItems: any[];
  transactions: any[];
  dateRange: { start: Date; end: Date };
}

export interface AIInsight {
  id: string;
  agentId: string;
  title: string;
  message: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  actionable: boolean;
  recommendations: string[];
  confidence: number;
  timestamp: string;
  dataPoints: string[];
}

class AIBusinessAnalyzer {
  private generateInsightPrompt(agentId: string, businessData: BusinessData): string {
    const { cashEntries, creditEntries, inventoryItems, transactions } = businessData;
    
    // CORRECTED LOGIC - Cash Sales (only Sales category, not Revenue)
    const cashSales = cashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount > 0 && entry.category === "Sales";
      })
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const creditSales = creditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalSales = cashSales + creditSales;
    
    // DEBUG: Log actual calculations to find the error
    console.log('=== AI INSIGHTS CALCULATION DEBUG ===');
    console.log('Cash Entries Count:', cashEntries.length);
    console.log('Cash Sales (Sales category inflows):', cashSales);
    console.log('Credit Sales:', creditSales);
    console.log('TOTAL SALES CALCULATED:', totalSales);
    console.log('====================================');
    
    // CORRECTED LOGIC - Cash COGS (only COGS category)
    const cashCOGS = cashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount < 0 && entry.category === "COGS";
      })
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditCOGS = creditEntries
      .filter(entry => entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalCOGS = cashCOGS + creditCOGS;
    
    // CORRECTED LOGIC - Cash Operating Expenses (outflows that are not COGS or Sales)
    const cashOperatingExpenses = cashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount < 0 && entry.category !== "COGS" && entry.category !== "Sales";
      })
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditOperatingExpenses = creditEntries
      .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const operatingExpenses = cashOperatingExpenses + creditOperatingExpenses;
    
    // EXACT MATCH with Profit Lens profit calculations
    const grossProfit = totalSales - totalCOGS;
    const netProfit = grossProfit - operatingExpenses;
    const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
    
    // EXACT MATCH with Cash Pulse calculations
    const totalInflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalOutflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0)
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const operatingCashFlow = totalInflow - totalOutflow;
    
    // EXACT MATCH with Cash Pulse receivables/payables
    const totalReceivables = creditEntries
      .filter(entry => entry.category === 'Sales' && !entry.isSettled)
      .reduce((sum, entry) => {
        const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
        return sum + remainingAmount;
      }, 0);
    
    const totalPayables = creditEntries
      .filter(entry => ['COGS', 'Operating Expenses', 'Assets', 'Others'].includes(entry.category) && !entry.isSettled)
      .reduce((sum, entry) => {
        const remainingAmount = parseFloat(entry.remainingAmount || entry.amount);
        return sum + remainingAmount;
      }, 0);

    // EXACT MATCH with Stock Tracker inventory valuation
    const stockWorth = inventoryItems
      .reduce((sum, item) => {
        const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
        const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
        return sum + (price * quantity);
      }, 0);

    const salesTransactionCount = cashEntries.filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && (entry.category === 'Sales' || entry.category === 'Revenue')).length;
    const creditSalesCount = creditEntries.filter(entry => entry.category === 'Sales').length;
    const totalSalesCount = salesTransactionCount + creditSalesCount;
    const avgOrderValue = totalSalesCount > 0 ? totalSales / totalSalesCount : 0;

    // EXACT MATCH with Business Drivers calculations - Financial Quadrant Metrics
    const totalOperatingExpenses = operatingExpenses;
    const grossProfitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
    const operatingMargin = totalSales > 0 ? ((grossProfit - totalOperatingExpenses) / totalSales) * 100 : 0;
    
    // Business health indicators from Business Drivers
    const cashFlowRatio = totalOutflow > 0 ? totalInflow / totalOutflow : totalInflow > 0 ? 10 : 1;
    const profitGrowthRate = netProfitMargin > 20 ? 15 : netProfitMargin > 10 ? 8 : netProfitMargin > 0 ? 3 : -5; // Simplified growth calculation
    
    // Inventory turnover and efficiency metrics
    const lowStockItems = inventoryItems.filter(item => {
      const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
      return quantity < 10;
    }).length;
    
    const highValueItems = inventoryItems.filter(item => {
      const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
      return price > 1000;
    }).length;

    const friendlyData = `Your complete business situation (using same calculations as Profit Lens, Cash Pulse & Business Drivers):
    
    FINANCIAL PERFORMANCE:
    - Total Sales: ₹${totalSales.toLocaleString()} (cash sales + credit sales)
    - Cost of Goods Sold: ₹${totalCOGS.toLocaleString()}
    - Gross Profit: ₹${grossProfit.toLocaleString()} (${grossProfitMargin.toFixed(1)}% gross margin)
    - Operating Expenses: ₹${operatingExpenses.toLocaleString()}
    - Net Profit: ₹${netProfit.toLocaleString()} (${netProfitMargin.toFixed(1)}% net profit margin)
    - Operating Margin: ${operatingMargin.toFixed(1)}%
    
    CASH FLOW HEALTH:
    - Operating Cash Flow: ₹${operatingCashFlow.toLocaleString()} (cash in - cash out)
    - Cash Flow Ratio: ${cashFlowRatio.toFixed(2)} (${cashFlowRatio > 1.5 ? 'Healthy' : cashFlowRatio > 1 ? 'Stable' : 'Tight'})
    - Customers still owe you: ₹${totalReceivables.toLocaleString()}
    - You still have to pay: ₹${totalPayables.toLocaleString()}
    
    OPERATIONS & INVENTORY:
    - Your stock is worth: ₹${stockWorth.toLocaleString()} across ${inventoryItems.length} items
    - Low stock items: ${lowStockItems} items need reordering
    - High value items: ${highValueItems} items worth over ₹1,000 each
    
    SALES PERFORMANCE:
    - Average order value: ₹${avgOrderValue.toFixed(0)}
    - Total sales transactions: ${totalSalesCount}
    - Estimated growth rate: ${profitGrowthRate > 0 ? '+' : ''}${profitGrowthRate.toFixed(1)}% based on current performance`;

    switch (agentId) {
      case 'cash-flow-guardian':
        return `${friendlyData}
        
        You're the caring Cash Flow Guardian! Focus on their complete cash flow picture:
        - Cash flow health: "Your cash flow ratio is ${cashFlowRatio.toFixed(2)} - ${cashFlowRatio > 1.5 ? 'Woohoo! That shows healthy cash management!' : cashFlowRatio > 1 ? 'You\'re staying stable, which is good!' : 'I see cash flow is tight. Let\'s work on this together.'}"
        - If operating cash flow is positive: "Great! ₹${operatingCashFlow.toLocaleString()} positive operating cash flow gives you breathing room"
        - If tight: "With ₹${operatingCashFlow.toLocaleString()} cash flow, let's focus on the ₹${totalReceivables.toLocaleString()} customers owe you"
        - Business Drivers insight: "Your ${cashFlowRatio > 1.5 ? 'strong' : 'developing'} cash position supports your ${netProfitMargin.toFixed(1)}% profit margin"
        - Give 1-2 encouraging sentences about cash flow improvement strategies.`;

      case 'profit-maximizer':
        return `${friendlyData}
        
        You're the excited Profit Maximizer! Celebrate their complete profit picture:
        - Overall performance: "Hey! You achieved ₹${netProfit.toLocaleString()} net profit with ${netProfitMargin.toFixed(1)}% net margin from ₹${totalSales.toLocaleString()} in sales!"
        - Profit structure celebration: "Your gross profit is ₹${grossProfit.toLocaleString()} (${grossProfitMargin.toFixed(1)}% gross margin) and operating margin is ${operatingMargin.toFixed(1)}%"
        - Performance assessment: ${netProfitMargin > 15 ? '"That\'s amazing profit performance!"' : netProfitMargin > 5 ? '"Solid profitability - let\'s optimize further!"' : '"Let\'s boost these margins together!"'}
        - Business Drivers insight: "With estimated ${profitGrowthRate > 0 ? '+' : ''}${profitGrowthRate.toFixed(1)}% growth rate, your profit trajectory looks ${profitGrowthRate > 10 ? 'excellent' : profitGrowthRate > 0 ? 'promising' : 'challenging but improvable'}"
        - Cost breakdown: "COGS at ₹${totalCOGS.toLocaleString()} and operating expenses at ₹${operatingExpenses.toLocaleString()} - here's how to optimize"
        - Give 1-2 enthusiastic sentences about profit margin improvement strategies.`;

      case 'sales-coach':
        return `${friendlyData}
        
        You're the motivating Sales Coach! Focus on their sales achievements:
        - Celebrate their sales: "Great job on ₹${totalSales.toLocaleString()} in total sales from ${totalSalesCount} transactions!"
        - Highlight their average: "Your average order value is ₹${avgOrderValue.toFixed(0)} per sale - nice work!"
        - Set friendly goals: "Want to try increasing your average order value by 10% next month? I think you can do it!"
        - Give 1-2 encouraging sentences about boosting sales revenue.`;

      case 'efficiency-orchestrator':
        return `${friendlyData}
        
        You're the helpful Efficiency Orchestrator! Optimize their complete operations:
        - Inventory efficiency: "You have ₹${stockWorth.toLocaleString()} in stock across ${inventoryItems.length} items, with ${lowStockItems} items needing reordering"
        - High-value focus: "Your ${highValueItems} high-value items (₹1,000+) need special attention for maximum returns"
        - Operational metrics: "With ${totalSalesCount} transactions averaging ₹${avgOrderValue.toFixed(0)}, your ${operatingMargin.toFixed(1)}% operating margin shows room for streamlining"
        - Cost structure: "Managing ₹${totalCOGS.toLocaleString()} COGS and ₹${operatingExpenses.toLocaleString()} operating expenses efficiently"
        - Business Drivers insight: "Your ${cashFlowRatio.toFixed(2)} cash flow ratio and ${netProfitMargin.toFixed(1)}% net margin indicate ${cashFlowRatio > 1.5 && netProfitMargin > 10 ? 'well-optimized' : 'optimization opportunities in'} operations"
        - Give 1-2 practical sentences about operational efficiency improvements and cost optimization.`;

      case 'growth-catalyst':
        return `${friendlyData}
        
        You're the exciting Growth Catalyst! Identify comprehensive growth opportunities:
        - Foundation strength: "With ₹${totalSales.toLocaleString()} in sales, ${netProfitMargin.toFixed(1)}% net margin, and ${grossProfitMargin.toFixed(1)}% gross margin, your foundation is ${netProfitMargin > 10 ? 'excellent' : 'solid'} for growth!"
        - Growth trajectory: "Your estimated ${profitGrowthRate > 0 ? '+' : ''}${profitGrowthRate.toFixed(1)}% growth rate shows ${profitGrowthRate > 10 ? 'accelerating' : profitGrowthRate > 0 ? 'positive' : 'recovery'} momentum"
        - Market expansion potential: "₹${avgOrderValue.toFixed(0)} average order value across ${totalSalesCount} transactions indicates room to increase customer value"
        - Capital for growth: "₹${operatingCashFlow.toLocaleString()} operating cash flow and ${cashFlowRatio.toFixed(2)} cash flow ratio provide ${cashFlowRatio > 1.5 ? 'strong' : 'adequate'} expansion capital"
        - Asset leverage: "₹${stockWorth.toLocaleString()} inventory (${inventoryItems.length} items, ${highValueItems} high-value) ready for scaling strategies"
        - Business Drivers opportunity: "Your ${operatingMargin.toFixed(1)}% operating margin suggests ${operatingMargin > 15 ? 'premium positioning' : operatingMargin > 5 ? 'efficiency gains' : 'margin improvement'} growth opportunities"
        - Give 1-2 forward-looking sentences about strategic growth initiatives and market expansion.`;

      default:
        return `${friendlyData}
        
        Give general encouraging business advice using everyday language.`;
    }
  }

  async generateInsight(agentId: string, businessData: BusinessData): Promise<AIInsight> {
    try {
      // Calculate key metrics for priority assessment and data points
      const { cashEntries, creditEntries, inventoryItems } = businessData;
      
      // Calculate financial metrics - CORRECTED LOGIC to match actual data
      // Cash Sales (inflow entries with Sales category)
      const cashSales = cashEntries
        .filter(entry => {
          const amount = parseFloat(entry.amount?.toString() || '0');
          return amount > 0 && entry.category === "Sales";
        })
        .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
      
      // Credit Sales (regardless of settlement status to show total sales)
      const creditSales = creditEntries
        .filter(entry => entry.category === "Sales")
        .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
      
      const totalSales = cashSales + creditSales;
      
      // AI Analytics: Real-time calculation of comprehensive business metrics
      
      const totalInflow = cashEntries
        .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0)
        .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
      
      const totalOutflow = cashEntries
        .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0)
        .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
      
      const operatingCashFlow = totalInflow - totalOutflow;
      
      // Cash COGS (outflow entries with COGS category - take absolute value)
      const cashCOGS = cashEntries
        .filter(entry => {
          const amount = parseFloat(entry.amount?.toString() || '0');
          return amount < 0 && entry.category === "COGS";
        })
        .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
      
      const creditCOGS = creditEntries
        .filter(entry => entry.category === "COGS")
        .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
      
      const totalCOGS = cashCOGS + creditCOGS;
      
      // Cash Operating Expenses (outflow entries that are NOT COGS or Sales)
      const cashOperatingExpenses = cashEntries
        .filter(entry => {
          const amount = parseFloat(entry.amount?.toString() || '0');
          return amount < 0 && entry.category !== "COGS" && entry.category !== "Sales";
        })
        .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
      
      const creditOperatingExpenses = creditEntries
        .filter(entry => ["Operating Expenses", "Assets", "Others"].includes(entry.category))
        .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
      
      const operatingExpenses = cashOperatingExpenses + creditOperatingExpenses;
      
      const grossProfit = totalSales - totalCOGS;
      const netProfit = grossProfit - operatingExpenses;
      const netProfitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
      
      const stockWorth = inventoryItems
        .reduce((sum, item) => {
          const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
          const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
          return sum + (price * quantity);
        }, 0);
      
      const salesTransactionCount = cashEntries.filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && (entry.category === 'Sales' || entry.category === 'Revenue')).length;
      const creditSalesCount = creditEntries.filter(entry => entry.category === 'Sales').length;
      const totalSalesCount = salesTransactionCount + creditSalesCount;
      
      const prompt = this.generateInsightPrompt(agentId, businessData);
      
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system", 
            content: "You are a caring, enthusiastic business friend who celebrates wins and encourages during tough times. Use everyday language like 'money coming in', 'you have to pay', 'you're yet to receive', 'you just made XX% profit from sales after paying all costs'. Start with phrases like 'Woohoo!', 'Hey!', 'Here's what I noticed about your business today...', 'I know money's been tight. Let's figure out some small steps to help.' Keep it to 1-2 sentences max and always sound encouraging."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 200,
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content || "No insights available at this time.";
      
      // Extract insights and create structured response
      const insights = content.split('\n').filter(line => line.trim().length > 0);
      const mainInsight = insights[0] || content;
      
      // Determine priority based on comprehensive business health using calculated values
      let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      
      // Use operating cash flow and net profit margin for priority assessment
      if (operatingCashFlow < -10000 || netProfitMargin < -10) priority = 'Critical';
      else if (operatingCashFlow < -5000 || netProfitMargin < 0) priority = 'High';
      else if (operatingCashFlow > 0 && netProfitMargin > 10) priority = 'Low';
      else priority = 'Medium';

      // Generate comprehensive data points with real-time business intelligence

      return {
        id: `${agentId}-${Date.now()}`,
        agentId,
        title: `${agentId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} Insight`,
        message: mainInsight,
        priority,
        actionable: true,
        recommendations: insights.slice(1) || [],
        confidence: 0.85,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Net Profit: ₹${netProfit.toLocaleString()} (${netProfitMargin.toFixed(1)}% margin)`,
          `Operating Cash Flow: ₹${operatingCashFlow.toLocaleString()}`,
          `Total Sales: ₹${totalSales.toLocaleString()} from ${totalSalesCount} transactions`,
          `Stock Value: ₹${stockWorth.toLocaleString()} across ${businessData.inventoryItems.length} items`
        ]
      };
    } catch (error) {
      console.error('AI insight generation error:', error);
      
      // Return fallback insight based on data analysis
      return this.generateFallbackInsight(agentId, businessData);
    }
  }

  private generateFallbackInsight(agentId: string, businessData: BusinessData): AIInsight {
    const { cashEntries, creditEntries, inventoryItems } = businessData;
    
    // Calculate same metrics as main insight generation for consistency - CORRECTED LOGIC
    const cashSales = cashEntries
      .filter(entry => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return amount > 0 && entry.category === "Sales";
      })
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const creditSales = creditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalSales = cashSales + creditSales;
    
    const totalInflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalOutflow = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0)
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const operatingCashFlow = totalInflow - totalOutflow;

    let message = "Your business data is being analyzed for insights.";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';

    switch (agentId) {
      case 'cash-flow-guardian':
        if (operatingCashFlow > 0) {
          message = `Woohoo! Your cash flow is ₹${operatingCashFlow.toLocaleString()} positive - that's awesome!`;
          priority = 'Low';
        } else {
          message = `I see your cash flow is tight at ₹${operatingCashFlow.toLocaleString()}. Let's figure out some small steps to help.`;
          priority = 'High';
        }
        break;
      
      case 'profit-maximizer':
        const netProfitMargin = totalSales > 0 ? ((totalSales - totalOutflow) / totalSales) * 100 : 0;
        message = `You've made ₹${totalSales.toLocaleString()} in sales with a ${netProfitMargin.toFixed(1)}% profit margin. With ${cashEntries.length} transactions, there's room for optimization.`;
        break;
        
      case 'sales-coach':
        const avgOrderValue = totalSales > 0 && cashSales > 0 ? totalSales / (cashEntries.filter(e => parseFloat(e.amount?.toString() || '0') > 0).length || 1) : 0;
        message = `Great job on ₹${totalSales.toLocaleString()} in total sales! Your average order value is ₹${avgOrderValue.toFixed(0)}. Consider tracking customer patterns to boost repeat sales.`;
        break;
        
      case 'efficiency-orchestrator':
        const stockWorth = inventoryItems.reduce((sum, item) => {
          const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
          const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
          return sum + (price * quantity);
        }, 0);
        message = `You have ₹${stockWorth.toLocaleString()} worth of stock across ${inventoryItems.length} items. Regular stock reviews can improve efficiency and reduce waste.`;
        break;
        
      case 'growth-catalyst':
        message = `With ₹${totalSales.toLocaleString()} in sales and ₹${operatingCashFlow.toLocaleString()} in operating cash flow, I see great growth potential! Consider analyzing your most profitable products for expansion opportunities.`;
        break;
    }

    return {
      id: `${agentId}-fallback-${Date.now()}`,
      agentId,
      title: `${agentId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} Analysis`,
      message,
      priority,
      actionable: true,
      recommendations: ["Review your data regularly", "Consider adding more transactions for better insights"],
      confidence: 0.75,
      timestamp: new Date().toISOString(),
      dataPoints: [
        `Operating Cash Flow: ₹${operatingCashFlow.toLocaleString()}`,
        `Total Sales: ₹${totalSales.toLocaleString()}`,
        `Total Cash Entries: ${cashEntries.length}`,
        `Inventory Items: ${inventoryItems.length}`
      ]
    };
  }

  async generateAllInsights(businessData: BusinessData): Promise<AIInsight[]> {
    const agentIds = ['cash-flow-guardian', 'profit-maximizer', 'sales-coach', 'efficiency-orchestrator', 'growth-catalyst'];
    
    const insights = await Promise.all(
      agentIds.map(agentId => this.generateInsight(agentId, businessData))
    );
    
    return insights;
  }
}

export const aiBusinessAnalyzer = new AIBusinessAnalyzer();