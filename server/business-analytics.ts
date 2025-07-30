// Enhanced Business Analytics Engine for The Donna
import { storage } from './mongodb-adapter';

export interface BusinessMetrics {
  cashFlowHealth: {
    netCashFlow: number;
    totalInflow: number;
    totalOutflow: number;
    cashFlowRatio: number;
    healthStatus: 'Critical' | 'Poor' | 'Fair' | 'Good' | 'Excellent';
  };
  profitability: {
    totalRevenue: number;
    totalExpenses: number;
    grossProfit: number;
    profitMargin: number;
    monthlyGrowth: number;
  };
  inventory: {
    totalValue: number;
    totalItems: number;
    lowStockAlerts: number;
    fastMovingItems: string[];
    slowMovingItems: string[];
  };
  receivables: {
    totalOutstanding: number;
    avgCollectionDays: number;
    overdueAmount: number;
    collectionEfficiency: number;
  };
  businessHealth: {
    overallScore: number;
    riskFactors: string[];
    opportunities: string[];
    recommendations: string[];
  };
}

class BusinessAnalyticsEngine {
  async calculateComprehensiveMetrics(userId: string, dateRange?: { start: Date; end: Date }): Promise<BusinessMetrics> {
    try {
      // Fetch all business data for the user
      const [cashEntries, creditEntries, inventoryItems, transactions] = await Promise.all([
        storage.getCashEntries(userId),
        storage.getCreditEntries(userId),
        storage.getInventoryItems(userId),
        storage.getTransactions(userId)
      ]);

      // Filter by date range if provided
      const filteredCashEntries = dateRange ? 
        cashEntries.filter(entry => {
          const entryDate = new Date(entry.date);
          return entryDate >= dateRange.start && entryDate <= dateRange.end;
        }) : cashEntries;

      const filteredCreditEntries = dateRange ?
        creditEntries.filter(entry => {
          const entryDate = new Date(entry.createdAt);
          return entryDate >= dateRange.start && entryDate <= dateRange.end;
        }) : creditEntries;

      // Calculate Cash Flow Health - INCLUDING Assets (all entries affect cash flow)
      const totalInflow = filteredCashEntries
        .filter(entry => entry.type === 'inflow')
        .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

      const totalOutflow = filteredCashEntries
        .filter(entry => entry.type === 'outflow')
        .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

      const netCashFlow = totalInflow - totalOutflow;
      const cashFlowRatio = totalOutflow > 0 ? totalInflow / totalOutflow : totalInflow > 0 ? 10 : 1;

      let healthStatus: 'Critical' | 'Poor' | 'Fair' | 'Good' | 'Excellent' = 'Fair';
      if (netCashFlow < -10000) healthStatus = 'Critical';
      else if (netCashFlow < -5000) healthStatus = 'Poor';
      else if (netCashFlow < 0) healthStatus = 'Fair';
      else if (netCashFlow < 10000) healthStatus = 'Good';
      else healthStatus = 'Excellent';

      // Calculate Profitability - EXCLUDING Assets (Assets don't affect profit/loss)
      const totalRevenue = filteredCashEntries
        .filter(entry => entry.type === 'inflow' && (entry.category === 'Sales' || entry.category === 'Revenue'))
        .reduce((sum, entry) => sum + parseFloat(entry.amount.toString()), 0);

      // Exclude Assets from profit calculations - Assets are investments, not expenses
      const totalExpenses = filteredCashEntries
        .filter(entry => entry.type === 'outflow' && entry.category !== 'Assets')
        .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount.toString())), 0);

      const grossProfit = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

      // Calculate monthly growth (simplified - would need historical data for accurate calculation)
      const monthlyGrowth = profitMargin > 20 ? 15 : profitMargin > 10 ? 8 : profitMargin > 0 ? 3 : -5;

      // Calculate Inventory Metrics - Fix undefined error
      const totalValue = inventoryItems
        .reduce((sum, item) => {
          const sellingPrice = item.sellingPrice ? parseFloat(item.sellingPrice.toString()) : 0;
          const quantity = item.quantity ? parseFloat(item.quantity.toString()) : 0;
          return sum + (sellingPrice * quantity);
        }, 0);

      const lowStockItems = inventoryItems.filter(item => {
        const quantity = item.quantity ? parseFloat(item.quantity.toString()) : 0;
        return quantity < 10;
      });
      
      // Simulate fast/slow moving analysis based on quantity and transactions
      const fastMovingItems = inventoryItems
        .filter(item => {
          const quantity = item.quantity ? parseFloat(item.quantity.toString()) : 0;
          return quantity < 20;
        })
        .map(item => item.name || 'Unknown Item')
        .slice(0, 3);

      const slowMovingItems = inventoryItems
        .filter(item => {
          const quantity = item.quantity ? parseFloat(item.quantity.toString()) : 0;
          return quantity > 50;
        })
        .map(item => item.name || 'Unknown Item')
        .slice(0, 3);

      // Calculate Receivables - Fix undefined error
      const totalOutstanding = filteredCreditEntries
        .filter(entry => entry.category === 'Sales')
        .reduce((sum, entry) => {
          const remainingBalance = entry.remainingBalance ? parseFloat(entry.remainingBalance.toString()) : 0;
          return sum + remainingBalance;
        }, 0);

      const overdueAmount = filteredCreditEntries
        .filter(entry => {
          if (!entry.dueDate) return false;
          const dueDate = new Date(entry.dueDate);
          const remainingBalance = entry.remainingBalance ? parseFloat(entry.remainingBalance.toString()) : 0;
          return dueDate < new Date() && remainingBalance > 0;
        })
        .reduce((sum, entry) => {
          const remainingBalance = entry.remainingBalance ? parseFloat(entry.remainingBalance.toString()) : 0;
          return sum + remainingBalance;
        }, 0);

      // Simplified collection metrics
      const avgCollectionDays = 30; // Would calculate from actual payment dates
      const collectionEfficiency = overdueAmount === 0 ? 100 : Math.max(0, 100 - ((overdueAmount / totalOutstanding) * 100));

      // Calculate Business Health Score
      let overallScore = 0;
      const riskFactors: string[] = [];
      const opportunities: string[] = [];
      const recommendations: string[] = [];

      // Health score calculation (0-100)
      if (healthStatus === 'Excellent') overallScore += 30;
      else if (healthStatus === 'Good') overallScore += 25;
      else if (healthStatus === 'Fair') overallScore += 15;
      else if (healthStatus === 'Poor') overallScore += 10;
      else overallScore += 5;

      if (profitMargin > 20) overallScore += 25;
      else if (profitMargin > 10) overallScore += 20;
      else if (profitMargin > 0) overallScore += 10;
      else overallScore += 0;

      if (collectionEfficiency > 90) overallScore += 20;
      else if (collectionEfficiency > 70) overallScore += 15;
      else if (collectionEfficiency > 50) overallScore += 10;
      else overallScore += 5;

      if (totalValue > 0) overallScore += 15;
      if (lowStockItems.length === 0) overallScore += 10;

      // Risk factors
      if (netCashFlow < 0) riskFactors.push('Negative cash flow');
      if (profitMargin < 5) riskFactors.push('Low profit margins');
      if (overdueAmount > totalOutstanding * 0.3) riskFactors.push('High overdue receivables');
      if (lowStockItems.length > 5) riskFactors.push('Multiple low-stock items');

      // Opportunities
      if (profitMargin > 15) opportunities.push('Reinvest profits in growth');
      if (cashFlowRatio > 1.5) opportunities.push('Consider expansion opportunities');
      if (totalValue > 0) opportunities.push('Optimize inventory turnover');
      if (collectionEfficiency > 80) opportunities.push('Expand credit sales');

      // Recommendations
      if (netCashFlow < 0) recommendations.push('Focus on receivables collection');
      if (profitMargin < 10) recommendations.push('Review pricing strategy');
      if (lowStockItems.length > 0) recommendations.push('Restock low inventory items');
      if (totalRevenue === 0) recommendations.push('Focus on sales generation');

      return {
        cashFlowHealth: {
          netCashFlow,
          totalInflow,
          totalOutflow,
          cashFlowRatio,
          healthStatus
        },
        profitability: {
          totalRevenue,
          totalExpenses,
          grossProfit,
          profitMargin,
          monthlyGrowth
        },
        inventory: {
          totalValue,
          totalItems: inventoryItems.length,
          lowStockAlerts: lowStockItems.length,
          fastMovingItems,
          slowMovingItems
        },
        receivables: {
          totalOutstanding,
          avgCollectionDays,
          overdueAmount,
          collectionEfficiency
        },
        businessHealth: {
          overallScore,
          riskFactors,
          opportunities,
          recommendations
        }
      };

    } catch (error) {
      console.error('Business analytics calculation error:', error);
      throw new Error('Failed to calculate business metrics');
    }
  }

  async generateExecutiveSummary(userId: string): Promise<{
    summary: string;
    keyInsights: string[];
    actionItems: string[];
    healthScore: number;
  }> {
    const metrics = await this.calculateComprehensiveMetrics(userId);
    
    const summary = `Business Health Score: ${metrics.businessHealth.overallScore}/100. ` +
      `Cash Flow Status: ${metrics.cashFlowHealth.healthStatus}. ` +
      `Profit Margin: ${metrics.profitability.profitMargin.toFixed(1)}%. ` +
      `Collection Efficiency: ${metrics.receivables.collectionEfficiency.toFixed(1)}%.`;

    const keyInsights = [
      `Net cash flow of ₹${metrics.cashFlowHealth.netCashFlow.toLocaleString()} indicates ${metrics.cashFlowHealth.healthStatus.toLowerCase()} financial health`,
      `Profit margin of ${metrics.profitability.profitMargin.toFixed(1)}% ${metrics.profitability.profitMargin > 15 ? 'shows strong' : metrics.profitability.profitMargin > 5 ? 'indicates moderate' : 'suggests weak'} profitability`,
      `Inventory worth ₹${metrics.inventory.totalValue.toLocaleString()} across ${metrics.inventory.totalItems} items`,
      `Outstanding receivables of ₹${metrics.receivables.totalOutstanding.toLocaleString()} with ${metrics.receivables.collectionEfficiency.toFixed(1)}% collection rate`
    ];

    const actionItems = [
      ...metrics.businessHealth.recommendations,
      ...metrics.businessHealth.opportunities.map(opp => `Opportunity: ${opp}`)
    ].slice(0, 5);

    return {
      summary,
      keyInsights,
      actionItems,
      healthScore: metrics.businessHealth.overallScore
    };
  }
}

export const businessAnalytics = new BusinessAnalyticsEngine();