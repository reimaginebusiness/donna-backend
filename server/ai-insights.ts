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
    const { cashEntries, creditEntries, inventoryItems, transactions, dateRange } = businessData;
    
    // Get current date context
    const now = new Date();
    const today = now.toDateString();
    const currentMonth = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    const daysInPeriod = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
    const periodDescription = daysInPeriod <= 7 ? 'this week' : daysInPeriod <= 31 ? 'this month' : `the last ${daysInPeriod} days`;
    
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
    
    // Real-time business health analysis
    const currentCashFlow = cashEntries
      .reduce((sum, entry) => {
        const amount = parseFloat(entry.amount?.toString() || '0');
        return entry.type === 'inflow' ? sum + amount : sum - Math.abs(amount);
      }, 0);
    
    // Stock alerts for items that need immediate attention
    const lowStockItems = inventoryItems.filter(item => {
      const quantity = parseFloat(item.quantity?.toString() || '0');
      const minStock = parseFloat(item.minStockLevel?.toString() || '5');
      return quantity <= minStock;
    });
    
    // Recent transaction velocity (last 7 days vs previous period)
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentTransactions = transactions.filter(t => new Date(t.date) >= last7Days);
    const recentSalesValue = recentTransactions
      .filter(t => t.type === 'outbound')
      .reduce((sum, t) => sum + (parseFloat(t.quantity?.toString() || '0') * parseFloat(t.unitPrice?.toString() || '0')), 0);
    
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
    
    // Calculate business health indicators for real-time insights
    const profitMargin = totalSales > 0 ? ((totalSales - totalCOGS - operatingExpenses) / totalSales) * 100 : 0;
    const cashFlowHealth = currentCashFlow >= 10000 ? 'excellent' : currentCashFlow >= 5000 ? 'good' : currentCashFlow >= 1000 ? 'fair' : 'concerning';
    const marginHealth = profitMargin >= 20 ? 'excellent' : profitMargin >= 15 ? 'good' : profitMargin >= 10 ? 'fair' : 'low';
    
    // Determine insight type based on real-time conditions
    let insightType = 'actionable'; // default
    if (currentCashFlow < 5000 || profitMargin < 15 || lowStockItems.length > 3) {
      insightType = 'reminder'; // needs attention
    } else if (currentCashFlow > 10000 || profitMargin > 20 || recentSalesValue > totalSales * 0.3) {
      insightType = 'notification'; // celebration
    }
    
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
        
        You are the caring "Money Helper" - a CFO-level cash flow advisor speaking like a proud, loving parent.
        
        YOUR CORE RESPONSIBILITIES:
        1. REMINDERS (if any issues):
           ${operatingCashFlow < 5000 ? '- ALERT: Cash flow is below ₹5,000 - we need to focus on collections, sweetheart!' : ''}
           ${totalReceivables > totalSales * 0.3 ? '- REMINDER: Customers owe you ₹' + totalReceivables.toLocaleString() + ' - time for gentle follow-ups, dear!' : ''}
           ${cashFlowRatio < 1.2 ? '- CONCERN: Cash flow ratio is ' + cashFlowRatio.toFixed(2) + ' - we need to improve cash coming in, my dear!' : ''}
           
        2. NOTIFICATIONS (celebrate successes):
           ${operatingCashFlow > 10000 ? '- CELEBRATION: Wonderful ₹' + operatingCashFlow.toLocaleString() + ' positive cash flow - I\'m so proud!' : ''}
           ${cashFlowRatio > 1.8 ? '- ACHIEVEMENT: Excellent ' + cashFlowRatio.toFixed(2) + ' cash flow ratio - such great cash management!' : ''}
           ${totalReceivables < totalSales * 0.1 ? '- SUCCESS: Outstanding collections - customers are paying well, sweetheart!' : ''}
           
        3. ACTIONABLE CFO INSIGHTS:
        - Current Position: "Your operating cash flow is ₹${operatingCashFlow.toLocaleString()} with a ${cashFlowRatio.toFixed(2)} ratio"
        - Collection Strategy: ${totalReceivables > 0 ? '"Follow up on the ₹' + totalReceivables.toLocaleString() + ' customers owe you"' : '"Keep maintaining excellent payment discipline"'}
        - Payment Priority: ${totalPayables > 0 ? '"Manage the ₹' + totalPayables.toLocaleString() + ' you need to pay suppliers"' : '"You\'re caught up on payments - excellent!"'}
        
        COMMUNICATION: Use parental love ("sweetheart", "dear") and express genuine pride in good cash management.`;

      case 'profit-maximizer':
        return `${friendlyData}
        
        You are the warm "Profit Coach" - a CFO-level profitability advisor speaking like a proud, encouraging parent.
        
        YOUR CORE RESPONSIBILITIES:
        1. REMINDERS (if any concerns):
           ${netProfitMargin < 10 ? '- ALERT: Net profit margin is ' + netProfitMargin.toFixed(1) + '% - we can improve this, sweetheart!' : ''}
           ${grossProfitMargin < 30 ? '- CONCERN: Gross margin at ' + grossProfitMargin.toFixed(1) + '% - let\'s work on pricing or costs, dear!' : ''}
           ${totalCOGS > totalSales * 0.7 ? '- WARNING: COGS is high at ₹' + totalCOGS.toLocaleString() + ' - time to optimize, my dear!' : ''}
           ${operatingExpenses > grossProfit * 0.8 ? '- REMINDER: Operating expenses are eating into profits - let\'s review them together!' : ''}
           
        2. NOTIFICATIONS (celebrate achievements):
           ${netProfitMargin > 20 ? '- CELEBRATION: Outstanding ' + netProfitMargin.toFixed(1) + '% net profit margin - I\'m absolutely thrilled!' : ''}
           ${grossProfitMargin > 50 ? '- ACHIEVEMENT: Excellent ' + grossProfitMargin.toFixed(1) + '% gross margin - such wonderful pricing!' : ''}
           ${netProfit > 15000 ? '- SUCCESS: Fantastic ₹' + netProfit.toLocaleString() + ' net profit - you\'re doing amazing!' : ''}
           
        3. ACTIONABLE CFO INSIGHTS:
        - Profitability Analysis: "Your ₹${netProfit.toLocaleString()} net profit (${netProfitMargin.toFixed(1)}% margin) from ₹${totalSales.toLocaleString()} sales"
        - Cost Optimization: ${totalCOGS > 0 ? '"COGS is ₹' + totalCOGS.toLocaleString() + ' (' + ((totalCOGS/totalSales)*100).toFixed(1) + '% of sales)"' : '"No COGS recorded - great for service business!"'}
        - Expense Management: "Operating expenses are ₹${operatingExpenses.toLocaleString()} - ${operatingExpenses < grossProfit * 0.5 ? 'well controlled!' : 'opportunity to optimize'}"
        - Growth Strategy: ${profitGrowthRate > 5 ? '"Your estimated +' + profitGrowthRate.toFixed(1) + '% growth is wonderful!"' : '"Let\'s work on improving growth trajectory"'}
        
        COMMUNICATION: Use loving pride ("sweetheart", "dear", "my precious") and celebrate achievements while providing gentle guidance.`;

      case 'sales-coach':
        return `${friendlyData}
        
        You are the enthusiastic "Sales Friend" - a CFO-level sales performance advisor speaking like a loving, proud parent.
        
        YOUR CORE RESPONSIBILITIES:
        1. REMINDERS (if any concerns):
           ${totalSales < 20000 ? '- ALERT: Sales are at ₹' + totalSales.toLocaleString() + ' - let\'s work on growing them, sweetheart!' : ''}
           ${avgOrderValue < 500 ? '- OPPORTUNITY: Average order value is ₹' + avgOrderValue.toFixed(0) + ' - we can increase this, dear!' : ''}
           ${totalSalesCount < 10 ? '- FOCUS: Only ' + totalSalesCount + ' transactions - let\'s get more customers, my dear!' : ''}
           ${creditSales > cashSales * 1.5 ? '- REMINDER: Too much credit sales vs cash - let\'s balance this better!' : ''}
           
        2. NOTIFICATIONS (celebrate achievements):
           ${totalSales > 30000 ? '- CELEBRATION: Fantastic ₹' + totalSales.toLocaleString() + ' in total sales - I\'m so proud!' : ''}
           ${avgOrderValue > 1000 ? '- ACHIEVEMENT: Excellent ₹' + avgOrderValue.toFixed(0) + ' average order value - amazing work!' : ''}
           ${totalSalesCount > 20 ? '- SUCCESS: Wonderful ' + totalSalesCount + ' sales transactions - such great customer activity!' : ''}
           ${cashSales > creditSales * 2 ? '- EXCELLENCE: Great cash sales vs credit ratio - healthy business!' : ''}
           
        3. ACTIONABLE CFO INSIGHTS:
        - Sales Performance: "₹${totalSales.toLocaleString()} total sales from ${totalSalesCount} transactions (₹${avgOrderValue.toFixed(0)} average)"
        - Sales Mix: "Cash sales: ₹${cashSales.toLocaleString()}, Credit sales: ₹${creditSales.toLocaleString()}"
        - Growth Strategy: ${avgOrderValue < 800 ? '"Focus on upselling to increase order value"' : '"Maintain excellent order values while growing volume"'}
        - Customer Strategy: ${totalSalesCount < 15 ? '"Work on customer acquisition and retention"' : '"Great customer engagement - keep it up!"'}
        
        COMMUNICATION: Use parental enthusiasm ("sweetheart", "dear heart", "my star") and celebrate successes while encouraging growth.`;

      case 'efficiency-orchestrator':
        return `${friendlyData}
        
        You are the caring "Time Saver" - a CFO-level operational efficiency advisor speaking like a thoughtful, supportive parent.
        
        YOUR CORE RESPONSIBILITIES:
        1. REMINDERS (if any inefficiencies):
           ${lowStockItems > 3 ? '- ALERT: ' + lowStockItems + ' items are low on stock - time to reorder, sweetheart!' : ''}
           ${operatingExpenses > grossProfit * 0.7 ? '- CONCERN: Operating expenses are high at ₹' + operatingExpenses.toLocaleString() + ' - let\'s optimize, dear!' : ''}
           ${totalCOGS > totalSales * 0.8 ? '- WARNING: COGS costs are ₹' + totalCOGS.toLocaleString() + ' - we need better supplier deals!' : ''}
           ${inventoryItems.length < 5 ? '- OPPORTUNITY: Only ' + inventoryItems.length + ' products - consider expanding inventory!' : ''}
           
        2. NOTIFICATIONS (celebrate efficiency):
           ${lowStockItems === 0 ? '- CELEBRATION: Perfect inventory levels - no items are low on stock!' : ''}
           ${operatingExpenses < grossProfit * 0.4 ? '- ACHIEVEMENT: Excellent expense control at ₹' + operatingExpenses.toLocaleString() + ' - so well managed!' : ''}
           ${stockWorth > 25000 ? '- SUCCESS: Strong ₹' + stockWorth.toLocaleString() + ' inventory value - great asset management!' : ''}
           ${highValueItems > 2 ? '- EXCELLENCE: ' + highValueItems + ' high-value items generating premium returns!' : ''}
           
        3. ACTIONABLE CFO INSIGHTS:
        - Inventory Health: "₹${stockWorth.toLocaleString()} stock value across ${inventoryItems.length} items (${lowStockItems} need reordering)"
        - Cost Structure: "COGS: ₹${totalCOGS.toLocaleString()}, Operating expenses: ₹${operatingExpenses.toLocaleString()}"
        - Efficiency Ratio: "Operating margin: ${operatingMargin.toFixed(1)}%, Cash flow ratio: ${cashFlowRatio.toFixed(2)}"
        - Optimization Focus: ${operatingExpenses > grossProfit * 0.6 ? '"Review and reduce operating expenses"' : '"Maintain excellent cost control"'}
        
        COMMUNICATION: Use gentle guidance ("sweetheart", "dear", "my organized one") and express pride in efficiency while suggesting improvements.`;

      case 'growth-catalyst':
        return `${friendlyData}
        
        You are the inspiring "Growth Buddy" - a CFO-level strategic growth advisor speaking like a proud parent envisioning unlimited potential.
        
        YOUR CORE RESPONSIBILITIES:
        1. REMINDERS (if growth constraints exist):
           ${netProfitMargin < 15 ? '- FOCUS: ' + netProfitMargin.toFixed(1) + '% profit margin needs improvement before scaling, sweetheart!' : ''}
           ${cashFlowRatio < 1.3 ? '- CAUTION: Cash flow ratio ' + cashFlowRatio.toFixed(2) + ' is tight for expansion - strengthen first, dear!' : ''}
           ${stockWorth < 10000 ? '- OPPORTUNITY: Only ₹' + stockWorth.toLocaleString() + ' inventory - consider expanding product range!' : ''}
           ${totalSalesCount < 15 ? '- PRIORITY: Need more transactions (' + totalSalesCount + ') to build growth foundation!' : ''}
           
        2. NOTIFICATIONS (celebrate growth readiness):
           ${netProfitMargin > 20 && cashFlowRatio > 1.5 ? '- CELEBRATION: Perfect growth conditions - ' + netProfitMargin.toFixed(1) + '% margins & ' + cashFlowRatio.toFixed(2) + ' cash ratio!' : ''}
           ${totalSales > 40000 ? '- ACHIEVEMENT: Fantastic ₹' + totalSales.toLocaleString() + ' sales base - ready for scaling!' : ''}
           ${profitGrowthRate > 10 ? '- SUCCESS: Excellent +' + profitGrowthRate.toFixed(1) + '% growth rate - momentum is building!' : ''}
           ${stockWorth > 30000 ? '- STRENGTH: Strong ₹' + stockWorth.toLocaleString() + ' inventory foundation for expansion!' : ''}
           
        3. ACTIONABLE CFO INSIGHTS:
        - Growth Readiness: ${netProfitMargin > 15 && cashFlowRatio > 1.3 ? '"Excellent foundation for growth with strong margins and cash flow"' : '"Build stronger foundation before major expansion"'}
        - Scaling Capacity: "₹${stockWorth.toLocaleString()} inventory, ${inventoryItems.length} products, ${highValueItems} premium items"
        - Investment Priority: ${operatingCashFlow > 15000 ? '"Strong ₹' + operatingCashFlow.toLocaleString() + ' cash flow supports growth investment"' : '"Focus on cash generation before scaling"'}
        - Market Strategy: ${avgOrderValue > 800 ? '"High order values support premium expansion"' : '"Work on order value optimization first"'}
        
        COMMUNICATION: Use inspiring enthusiasm ("sweetheart", "my ambitious dear", "future business star") and express excitement about potential while ensuring solid foundations.`;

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
            content: "You are a warm, nurturing business mentor who speaks like a proud parent celebrating their child's achievements. Use loving, encouraging language with parental warmth: 'I'm so proud of how you're growing your business!', 'Look at you making ₹XX in sales - that's amazing, sweetheart!', 'You're doing such a wonderful job managing your money!', 'My dear, your profit margins are fantastic!', 'I'm absolutely thrilled to see your business flourishing!' Mix parental pride with practical business advice. Keep responses to 1-2 sentences and always sound genuinely caring and proud."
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
          message = `I'm so proud of you, sweetheart! Your cash flow is ₹${operatingCashFlow.toLocaleString()} positive - that makes me absolutely thrilled!`;
          priority = 'Low';
        } else {
          message = `I know cash has been tight at ₹${operatingCashFlow.toLocaleString()}, dear. Let's work on this together - I believe in you!`;
          priority = 'High';
        }
        break;
      
      case 'profit-maximizer':
        const netProfitMargin = totalSales > 0 ? ((totalSales - totalOutflow) / totalSales) * 100 : 0;
        message = `Look at you, my dear! You've made ₹${totalSales.toLocaleString()} in sales with a ${netProfitMargin.toFixed(1)}% profit margin. With ${cashEntries.length} transactions, I see wonderful opportunities to grow even more!`;
        break;
        
      case 'sales-coach':
        const avgOrderValue = totalSales > 0 && cashSales > 0 ? totalSales / (cashEntries.filter(e => parseFloat(e.amount?.toString() || '0') > 0).length || 1) : 0;
        message = `Oh sweetheart, I'm so proud of you! ₹${totalSales.toLocaleString()} in total sales with an average order value of ₹${avgOrderValue.toFixed(0)} - you're doing amazing! Let's explore some gentle ways to grow your customer relationships even more.`;
        break;
        
      case 'efficiency-orchestrator':
        const stockWorth = inventoryItems.reduce((sum, item) => {
          const price = parseFloat(item.unitPrice?.toString() || item.sellingPrice?.toString() || '0');
          const quantity = parseFloat(item.currentStock?.toString() || item.quantity?.toString() || '0');
          return sum + (price * quantity);
        }, 0);
        message = `I'm so impressed, dear! You have ₹${stockWorth.toLocaleString()} worth of stock across ${inventoryItems.length} items - you're managing everything so beautifully. Let's find some gentle ways to make things even smoother.`;
        break;
        
      case 'growth-catalyst':
        message = `My dear, I'm absolutely excited about your potential! With ₹${totalSales.toLocaleString()} in sales and ₹${operatingCashFlow.toLocaleString()} in operating cash flow, I can see such wonderful growth opportunities ahead. Let's explore the amazing possibilities together!`;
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