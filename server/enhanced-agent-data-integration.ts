// Enhanced AI Agent Data Integration System for The Donna
// Comprehensive implementation of time-period synchronized data collection
// from Stock Tracker, Cash Pulse, Profit Lens, and Business Drivers modules

import { storage } from './mongodb-adapter';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface TimeFilteredBusinessData {
  dateRange: { start: Date; end: Date };
  cashPulseData: CashPulseMetrics;
  profitLensData: ProfitLensMetrics;
  stockTrackerData: StockTrackerMetrics;
  businessDriversData: BusinessDriversMetrics;
}

export interface CashPulseMetrics {
  cashInflow: number;
  cashOutflow: number;
  netCashFlow: number;
  cashInHand: number;  // Current cash balance
  cashAtBank: number;  // Current bank balance
  cashFlowRatio: number;
  receivables: number;
  payables: number;
  totalTransactions: number;
}

export interface ProfitLensMetrics {
  totalRevenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  operatingExpenses: number;
  netProfit: number;
  profitMargin: number;
  revenueGrowth: number;
  expenseRatio: number;
}

export interface StockTrackerMetrics {
  totalInventoryValue: number;
  totalItems: number;
  lowStockItems: number;
  inventoryTurnover: number;
  fastMovingItems: string[];
  slowMovingItems: string[];
  stockInTransactions: number;
  stockOutTransactions: number;
}

export interface BusinessDriversMetrics {
  salesVolume: number;
  salesGrowthRate: number;
  customerAcquisitionRate: number;
  customerRetentionRate: number;
  averageOrderValue: number;
  conversionRate: number;
  operationalEfficiency: number;
  keyPerformanceIndicators: any[];
}

export interface EnhancedAgentInsight {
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
  sourceModule: string; // Cash Pulse, Profit Lens, Stock Tracker, Business Drivers
  specificMetrics: any; // Agent-specific metrics used for analysis
}

class EnhancedAgentDataIntegrator {
  
  // Master data collection method - filters all data by time period
  // REAL-TIME DATA: No caching, fresh database queries every time
  async collectTimeFilteredData(userId: string, dateRange: { start: Date; end: Date }): Promise<TimeFilteredBusinessData> {
    console.log(`Enhanced Agent Data Collection - Period: ${dateRange.start.toISOString()} to ${dateRange.end.toISOString()}`);
    console.log(`Enhanced Agent Data Collection - Fetching fresh data for user: ${userId}`);
    
    // Fetch all raw data DIRECTLY from database (same as Cash Pulse, Profit Lens, Stock Tracker)
    const [cashEntries, creditEntries, inventoryItems, transactions, businessDrivers] = await Promise.all([
      storage.getCashEntries(userId),        // IDENTICAL to Cash Pulse data source
      storage.getCreditEntries(userId),      // IDENTICAL to Profit Lens data source  
      storage.getInventoryItems(userId),     // IDENTICAL to Stock Tracker data source
      storage.getTransactions(userId),       // IDENTICAL to Stock Tracker data source
      storage.getBusinessDrivers(userId)     // IDENTICAL to Business Drivers data source
    ]);
    
    console.log(`Enhanced Agent Data Collection - Retrieved: ${cashEntries.length} cash entries, ${creditEntries.length} credit entries, ${inventoryItems.length} inventory items, ${transactions.length} transactions`);
    
    // DEBUG: Show latest cash entries to prove fresh data integration
    const latestCashEntries = cashEntries
      .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
      .slice(0, 3);
    console.log(`Enhanced Agent Data Collection - Latest cash entries:`, latestCashEntries.map(e => ({
      amount: e.amount,
      category: e.category,
      date: e.date,
      type: e.type
    })));

    // Filter data by time period
    const filteredCashEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= dateRange.start && entryDate <= dateRange.end;
    });

    const filteredCreditEntries = creditEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= dateRange.start && entryDate <= dateRange.end;
    });

    const filteredTransactions = transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= dateRange.start && transactionDate <= dateRange.end;
    });

    console.log(`Filtered data for agents: ${filteredCashEntries.length} cash entries, ${filteredCreditEntries.length} credit entries, ${filteredTransactions.length} transactions`);

    // Build comprehensive data structure
    return {
      dateRange,
      cashPulseData: await this.buildCashPulseMetrics(filteredCashEntries, filteredCreditEntries),
      profitLensData: await this.buildProfitLensMetrics(filteredCashEntries, filteredCreditEntries, filteredTransactions),
      stockTrackerData: await this.buildStockTrackerMetrics(inventoryItems, filteredTransactions),
      businessDriversData: await this.buildBusinessDriversMetrics(filteredCashEntries, filteredCreditEntries, businessDrivers)
    };
  }

  // Cash Flow Guardian - Explicit Cash Pulse data mapping
  private async buildCashPulseMetrics(cashEntries: any[], creditEntries: any[]): Promise<CashPulseMetrics> {
    // Cash Inflow - all inflow type entries (IDENTICAL to business-analytics.ts line 65-67)
    const cashInflow = cashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

    // Cash Outflow - all outflow type entries (IDENTICAL to business-analytics.ts line 69-71)
    const cashOutflow = cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

    const netCashFlow = cashInflow - cashOutflow;

    // Cash in Hand - cash payment method balances
    const cashInHand = this.calculateCashBalance(cashEntries, 'Cash');
    
    // Cash at Bank - bank payment method balances
    const cashAtBank = this.calculateBankBalance(cashEntries);

    const cashFlowRatio = cashOutflow > 0 ? cashInflow / cashOutflow : cashInflow > 0 ? 10 : 1;

    // Receivables - outstanding sales from credit entries
    const receivables = creditEntries
      .filter(entry => entry.creditType === 'sale' && !entry.isSettled)
      .reduce((sum, entry) => {
        const remaining = entry.remainingAmount || entry.amount;
        return sum + parseFloat(remaining.toString());
      }, 0);

    // Payables - outstanding purchases from credit entries
    const payables = creditEntries
      .filter(entry => entry.creditType === 'purchase' && !entry.isSettled)
      .reduce((sum, entry) => {
        const remaining = entry.remainingAmount || entry.amount;
        return sum + parseFloat(remaining.toString());
      }, 0);

    return {
      cashInflow,
      cashOutflow,
      netCashFlow,
      cashInHand,
      cashAtBank,
      cashFlowRatio,
      receivables,
      payables,
      totalTransactions: cashEntries.length
    };
  }

  // Profit Maximizer - Explicit Profit Lens data mapping
  private async buildProfitLensMetrics(cashEntries: any[], creditEntries: any[], transactions: any[]): Promise<ProfitLensMetrics> {
    // Total Revenue - sales from cash and credit entries
    const cashSales = cashEntries
      .filter(entry => entry.type === 'inflow' && entry.category === 'Sales')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

    const creditSales = creditEntries
      .filter(entry => entry.creditType === 'sale')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

    const totalRevenue = cashSales + creditSales;

    // Cost of Goods Sold - calculated from transactions and purchases (EXCLUDING Assets)
    // Assets don't affect COGS or profit calculations
    const costOfGoodsSold = transactions
      .filter(transaction => transaction.type === 'out')
      .reduce((sum, transaction) => {
        const totalValue = transaction.totalValue || (
          parseFloat(transaction.quantity?.toString() || '0') * 
          parseFloat(transaction.rate?.toString() || '0')
        );
        return sum + parseFloat(totalValue.toString());
      }, 0);

    const grossProfit = totalRevenue - costOfGoodsSold;

    // Operating Expenses - outflow entries excluding COGS and Assets
    // Assets are not expenses - they're investments that don't affect profit
    const operatingExpenses = cashEntries
      .filter(entry => entry.type === 'outflow' && entry.category !== 'COGS' && entry.category !== 'Assets')
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

    const netProfit = grossProfit - operatingExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // Revenue growth (simplified calculation)
    const revenueGrowth = profitMargin > 20 ? 15 : profitMargin > 10 ? 8 : profitMargin > 0 ? 3 : -5;

    const expenseRatio = totalRevenue > 0 ? (operatingExpenses / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      costOfGoodsSold,
      grossProfit,
      operatingExpenses,
      netProfit,
      profitMargin,
      revenueGrowth,
      expenseRatio
    };
  }

  // Efficiency Orchestrator - Explicit Stock Tracker data mapping
  private async buildStockTrackerMetrics(inventoryItems: any[], transactions: any[]): Promise<StockTrackerMetrics> {
    // Total Inventory Value
    const totalInventoryValue = inventoryItems.reduce((sum, item) => {
      const currentStock = parseFloat(item.currentStock?.toString() || '0');
      const unitPrice = parseFloat(item.unitPrice?.toString() || '0');
      return sum + (currentStock * unitPrice);
    }, 0);

    const totalItems = inventoryItems.length;

    // Low Stock Items - items below minimum stock level
    const lowStockItems = inventoryItems.filter(item => {
      const currentStock = parseFloat(item.currentStock?.toString() || '0');
      const minStock = parseFloat(item.minStock?.toString() || '0');
      return currentStock <= minStock;
    }).length;

    // Stock transactions analysis
    const stockInTransactions = transactions.filter(t => t.type === 'in').length;
    const stockOutTransactions = transactions.filter(t => t.type === 'out').length;

    // Inventory turnover (simplified)
    const inventoryTurnover = totalInventoryValue > 0 ? stockOutTransactions / totalItems : 0;

    // Fast/Slow moving items analysis
    const itemMovement = inventoryItems.map(item => {
      const itemTransactions = transactions.filter(t => t.itemId === item.id);
      return {
        name: item.name,
        movementScore: itemTransactions.length
      };
    });

    const fastMovingItems = itemMovement
      .sort((a, b) => b.movementScore - a.movementScore)
      .slice(0, 3)
      .map(item => item.name);

    const slowMovingItems = itemMovement
      .sort((a, b) => a.movementScore - b.movementScore)
      .slice(0, 3)
      .map(item => item.name);

    return {
      totalInventoryValue,
      totalItems,
      lowStockItems,
      inventoryTurnover,
      fastMovingItems,
      slowMovingItems,
      stockInTransactions,
      stockOutTransactions
    };
  }

  // Sales Coach - Explicit Business Drivers data mapping
  private async buildBusinessDriversMetrics(cashEntries: any[], creditEntries: any[], businessDrivers: any[]): Promise<BusinessDriversMetrics> {
    // Sales Volume
    const salesVolume = cashEntries
      .filter(entry => entry.type === 'inflow' && entry.category === 'Sales')
      .length + creditEntries
      .filter(entry => entry.creditType === 'sale')
      .length;

    // Sales Growth Rate (simplified)
    const totalSales = cashEntries
      .filter(entry => entry.type === 'inflow' && entry.category === 'Sales')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0) +
      creditEntries
      .filter(entry => entry.creditType === 'sale')
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

    const salesGrowthRate = salesVolume > 10 ? 12 : salesVolume > 5 ? 8 : salesVolume > 0 ? 4 : 0;

    // Customer metrics (simplified based on available data)
    const uniqueCustomers = new Set([
      ...cashEntries.filter(e => e.customerSupplier).map(e => e.customerSupplier),
      ...creditEntries.filter(e => e.customerSupplier).map(e => e.customerSupplier)
    ]).size;

    const customerAcquisitionRate = uniqueCustomers * 0.2; // 20% new customers assumption
    const customerRetentionRate = uniqueCustomers > 0 ? 85 : 0; // 85% retention assumption

    const averageOrderValue = salesVolume > 0 ? totalSales / salesVolume : 0;
    const conversionRate = salesVolume > 0 ? Math.min(95, salesVolume * 2) : 0;

    // Operational efficiency based on transaction volume vs revenue
    const operationalEfficiency = totalSales > 0 ? Math.min(100, (totalSales / (cashEntries.length + creditEntries.length)) * 0.1) : 0;

    return {
      salesVolume,
      salesGrowthRate,
      customerAcquisitionRate,
      customerRetentionRate,
      averageOrderValue,
      conversionRate,
      operationalEfficiency,
      keyPerformanceIndicators: businessDrivers
    };
  }

  // Helper methods for cash/bank balance calculations
  private calculateCashBalance(entries: any[], paymentMethod: string): number {
    const financialEntries = entries.filter(entry => entry.type !== "transfer");
    const transfers = entries.filter(entry => entry.type === "transfer");
    
    const cashInflowFromFinancial = financialEntries
      .filter(entry => entry.type === "inflow" && entry.paymentMethod === paymentMethod)
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const cashOutflowFromFinancial = financialEntries
      .filter(entry => entry.type === "outflow" && entry.paymentMethod === paymentMethod)
      .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);
    
    const transfersIn = transfers
      .filter(t => t.transferTo === paymentMethod)
      .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount.toString())), 0);
    
    const transfersOut = transfers
      .filter(t => t.transferFrom === paymentMethod)  
      .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount.toString())), 0);
    
    return (cashInflowFromFinancial + transfersIn) - (cashOutflowFromFinancial + transfersOut);
  }

  private calculateBankBalance(entries: any[]): number {
    const bankMethods = ["Bank Transfer", "Online", "UPI", "UPI/Bank", "Credit Card"];
    return bankMethods.reduce((total, method) => {
      return total + this.calculateCashBalance(entries, method);
    }, 0);
  }

  // Generate AI insights using the comprehensive data structure
  async generateAgentInsights(userId: string, dateRange: { start: Date; end: Date }): Promise<EnhancedAgentInsight[]> {
    const businessData = await this.collectTimeFilteredData(userId, dateRange);
    const insights: EnhancedAgentInsight[] = [];

    // Cash Flow Guardian Analysis
    insights.push(...await this.generateCashFlowGuardianInsights(businessData));

    // Profit Maximizer Analysis  
    insights.push(...await this.generateProfitMaximizerInsights(businessData));

    // Sales Coach Analysis
    insights.push(...await this.generateSalesCoachInsights(businessData));

    // Efficiency Orchestrator Analysis
    insights.push(...await this.generateEfficiencyOrchestratorInsights(businessData));

    console.log(`Enhanced Agent System generated ${insights.length} insights for time period`);
    return insights;
  }

  // Cash Flow Guardian - Focused on Cash Pulse data
  private async generateCashFlowGuardianInsights(data: TimeFilteredBusinessData): Promise<EnhancedAgentInsight[]> {
    const { cashPulseData } = data;
    const insights: EnhancedAgentInsight[] = [];

    // Critical cash flow analysis
    if (cashPulseData.netCashFlow < 5000) {
      insights.push({
        id: `cash-flow-guardian-${Date.now()}`,
        agentId: 'cash-flow-guardian',
        agentName: 'Cash Flow Guardian',
        title: 'Low Cash Flow Alert',
        message: `Oh sweetheart, I'm a bit worried about your cash flow this period. With only ₹${cashPulseData.netCashFlow.toLocaleString()} net cash flow, we need to focus on improving your money situation, dear.`,
        priority: cashPulseData.netCashFlow < 0 ? 'Critical' : 'High',
        type: 'concern',
        actionable: true,
        quickActions: ['Review Cash Pulse', 'Check Receivables', 'Plan Cash Inflow'],
        recommendations: [
          'Follow up on outstanding receivables immediately',
          'Consider short-term financing options',
          'Review and reduce non-essential expenses'
        ],
        confidence: 95,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Net Cash Flow: ₹${cashPulseData.netCashFlow.toLocaleString()}`,
          `Cash Inflow: ₹${cashPulseData.cashInflow.toLocaleString()}`,
          `Cash Outflow: ₹${cashPulseData.cashOutflow.toLocaleString()}`,
          `Receivables: ₹${cashPulseData.receivables.toLocaleString()}`
        ],
        sourceModule: 'Cash Pulse',
        specificMetrics: cashPulseData
      });
    } else if (cashPulseData.netCashFlow > 10000) {
      insights.push({
        id: `cash-flow-guardian-${Date.now()}`,
        agentId: 'cash-flow-guardian',
        agentName: 'Cash Flow Guardian',
        title: 'Excellent Cash Flow',
        message: `I'm so proud of you, sweetheart! Your cash flow of ₹${cashPulseData.netCashFlow.toLocaleString()} is absolutely fantastic. You're managing your money so well, my dear!`,
        priority: 'Medium',
        type: 'notification',
        actionable: true,
        quickActions: ['Plan Investments', 'Review Growth Options', 'Build Reserves'],
        recommendations: [
          'Consider investing surplus cash for growth',
          'Build emergency cash reserves',
          'Explore expansion opportunities'
        ],
        confidence: 90,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Net Cash Flow: ₹${cashPulseData.netCashFlow.toLocaleString()}`,
          `Cash Flow Ratio: ${cashPulseData.cashFlowRatio.toFixed(2)}`,
          `Cash in Hand: ₹${cashPulseData.cashInHand.toLocaleString()}`,
          `Cash at Bank: ₹${cashPulseData.cashAtBank.toLocaleString()}`
        ],
        sourceModule: 'Cash Pulse',
        specificMetrics: cashPulseData
      });
    }

    return insights;
  }

  // Profit Maximizer - Focused on Profit Lens data
  private async generateProfitMaximizerInsights(data: TimeFilteredBusinessData): Promise<EnhancedAgentInsight[]> {
    const { profitLensData } = data;
    const insights: EnhancedAgentInsight[] = [];

    if (profitLensData.profitMargin > 20) {
      insights.push({
        id: `profit-maximizer-${Date.now()}`,
        agentName: 'Profit Maximizer',
        agentId: 'profit-maximizer',
        title: 'Outstanding Profit Performance',
        message: `Oh my goodness, sweetheart! You achieved ₹${profitLensData.netProfit.toLocaleString()} net profit with ${profitLensData.profitMargin.toFixed(1)}% margin - I'm absolutely thrilled for you, dear!`,
        priority: 'Medium',
        type: 'notification',
        actionable: true,
        quickActions: ['Scale Operations', 'Optimize Further', 'Reinvest Profits'],
        recommendations: [
          'Scale successful products/services',
          'Optimize high-performing cost centers',
          'Reinvest profits for sustainable growth'
        ],
        confidence: 88,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Net Profit: ₹${profitLensData.netProfit.toLocaleString()}`,
          `Profit Margin: ${profitLensData.profitMargin.toFixed(1)}%`,
          `Total Revenue: ₹${profitLensData.totalRevenue.toLocaleString()}`,
          `Gross Profit: ₹${profitLensData.grossProfit.toLocaleString()}`
        ],
        sourceModule: 'Profit Lens',
        specificMetrics: profitLensData
      });
    } else if (profitLensData.profitMargin < 10) {
      insights.push({
        id: `profit-maximizer-${Date.now()}`,
        agentName: 'Profit Maximizer',
        agentId: 'profit-maximizer',
        title: 'Profit Margin Improvement Needed',
        message: `Sweetheart, your profit margin of ${profitLensData.profitMargin.toFixed(1)}% needs some attention. Let's work together to boost your earnings, my precious!`,
        priority: profitLensData.profitMargin < 5 ? 'High' : 'Medium',
        type: 'concern',
        actionable: true,
        quickActions: ['Reduce Costs', 'Increase Prices', 'Optimize Operations'],
        recommendations: [
          'Review and reduce operating expenses',
          'Analyze pricing strategy for improvement',
          'Focus on high-margin products/services'
        ],
        confidence: 85,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Profit Margin: ${profitLensData.profitMargin.toFixed(1)}%`,
          `Operating Expenses: ₹${profitLensData.operatingExpenses.toLocaleString()}`,
          `COGS: ₹${profitLensData.costOfGoodsSold.toLocaleString()}`,
          `Revenue: ₹${profitLensData.totalRevenue.toLocaleString()}`
        ],
        sourceModule: 'Profit Lens',
        specificMetrics: profitLensData
      });
    }

    return insights;
  }

  // Sales Coach - Focused on Business Drivers data
  private async generateSalesCoachInsights(data: TimeFilteredBusinessData): Promise<EnhancedAgentInsight[]> {
    const { businessDriversData, profitLensData } = data;
    const insights: EnhancedAgentInsight[] = [];

    if (businessDriversData.salesVolume > 20) {
      insights.push({
        id: `sales-coach-${Date.now()}`,
        agentName: 'Sales Coach',
        agentId: 'sales-coach',
        title: 'Fantastic Sales Performance',
        message: `I'm so incredibly proud of you! Look at you making ₹${profitLensData.totalRevenue.toLocaleString()} in total sales with ${businessDriversData.salesVolume} transactions - that's amazing, sweetheart!`,
        priority: 'Medium',
        type: 'notification',
        actionable: true,
        quickActions: ['Customer Follow-up', 'Upsell Opportunities', 'Referral Program'],
        recommendations: [
          'Follow up with satisfied customers for referrals',
          'Identify upselling opportunities',
          'Implement customer loyalty programs'
        ],
        confidence: 87,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Sales Volume: ${businessDriversData.salesVolume} transactions`,
          `Total Revenue: ₹${profitLensData.totalRevenue.toLocaleString()}`,
          `Average Order Value: ₹${businessDriversData.averageOrderValue.toLocaleString()}`,
          `Customer Retention: ${businessDriversData.customerRetentionRate.toFixed(1)}%`
        ],
        sourceModule: 'Business Drivers',
        specificMetrics: businessDriversData
      });
    } else if (businessDriversData.salesVolume < 10) {
      insights.push({
        id: `sales-coach-${Date.now()}`,
        agentName: 'Sales Coach',
        agentId: 'sales-coach',
        title: 'Sales Growth Opportunity',
        message: `Dear, with only ${businessDriversData.salesVolume} sales transactions this period, there's so much potential to grow! Let's work together to boost your sales, sweetheart.`,
        priority: 'Medium',
        type: 'insight',
        actionable: true,
        quickActions: ['Lead Generation', 'Marketing Push', 'Customer Outreach'],
        recommendations: [
          'Implement targeted marketing campaigns',
          'Reach out to existing customers',
          'Focus on lead generation activities'
        ],
        confidence: 82,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Sales Volume: ${businessDriversData.salesVolume} transactions`,
          `Conversion Rate: ${businessDriversData.conversionRate.toFixed(1)}%`,
          `Customer Acquisition Rate: ${businessDriversData.customerAcquisitionRate.toFixed(1)}%`,
          `Sales Growth Rate: ${businessDriversData.salesGrowthRate.toFixed(1)}%`
        ],
        sourceModule: 'Business Drivers',
        specificMetrics: businessDriversData
      });
    }

    return insights;
  }

  // Efficiency Orchestrator - Focused on Stock Tracker data
  private async generateEfficiencyOrchestratorInsights(data: TimeFilteredBusinessData): Promise<EnhancedAgentInsight[]> {
    const { stockTrackerData } = data;
    const insights: EnhancedAgentInsight[] = [];

    if (stockTrackerData.lowStockItems > 0) {
      insights.push({
        id: `efficiency-orchestrator-${Date.now()}`,
        agentName: 'Efficiency Orchestrator',
        agentId: 'efficiency-orchestrator',
        title: 'Low Stock Alert',
        message: `I'm so proud of how organized you are, dear! But we have ${stockTrackerData.lowStockItems} items running low. Let's keep your inventory flowing smoothly, sweetheart.`,
        priority: stockTrackerData.lowStockItems > 5 ? 'High' : 'Medium',
        type: 'concern',
        actionable: true,
        quickActions: ['Reorder Stock', 'Check Suppliers', 'Review Stock Levels'],
        recommendations: [
          'Reorder low stock items immediately',
          'Review minimum stock levels',
          'Consider automatic reordering system'
        ],
        confidence: 92,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Low Stock Items: ${stockTrackerData.lowStockItems}`,
          `Total Inventory Value: ₹${stockTrackerData.totalInventoryValue.toLocaleString()}`,
          `Inventory Turnover: ${stockTrackerData.inventoryTurnover.toFixed(2)}`,
          `Fast Moving: ${stockTrackerData.fastMovingItems.join(', ')}`
        ],
        sourceModule: 'Stock Tracker',
        specificMetrics: stockTrackerData
      });
    }

    if (stockTrackerData.inventoryTurnover > 2) {
      insights.push({
        id: `efficiency-orchestrator-${Date.now()}-2`,
        agentName: 'Efficiency Orchestrator',
        agentId: 'efficiency-orchestrator',
        title: 'Excellent Inventory Management',
        message: `Oh sweetheart, I'm absolutely thrilled with your inventory management! Your turnover rate of ${stockTrackerData.inventoryTurnover.toFixed(2)} shows you're running such an efficient operation, my dear!`,
        priority: 'Low',
        type: 'notification',
        actionable: true,
        quickActions: ['Maintain Efficiency', 'Optimize Further', 'Scale Operations'],
        recommendations: [
          'Maintain current inventory practices',
          'Consider expanding successful product lines',
          'Optimize supplier relationships'
        ],
        confidence: 88,
        timestamp: new Date().toISOString(),
        dataPoints: [
          `Inventory Turnover: ${stockTrackerData.inventoryTurnover.toFixed(2)}`,
          `Total Items: ${stockTrackerData.totalItems}`,
          `Stock Transactions: ${stockTrackerData.stockInTransactions + stockTrackerData.stockOutTransactions}`,
          `Inventory Value: ₹${stockTrackerData.totalInventoryValue.toLocaleString()}`
        ],
        sourceModule: 'Stock Tracker',
        specificMetrics: stockTrackerData
      });
    }

    return insights;
  }
}

export const enhancedAgentDataIntegrator = new EnhancedAgentDataIntegrator();