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
    
    // Calculate key metrics
    const totalCashInflow = cashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const totalCashOutflow = cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const netCashFlow = totalCashInflow - totalCashOutflow;
    
    const totalSales = cashEntries
      .filter(entry => entry.type === 'inflow' && (entry.category === 'Sales' || entry.category === 'Revenue'))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const totalExpenses = cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const pendingReceivables = creditEntries
      .filter(entry => entry.category === 'Sales' && parseFloat(entry.remainingBalance) > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingBalance), 0);
    
    const pendingPayables = creditEntries
      .filter(entry => entry.category !== 'Sales' && parseFloat(entry.remainingBalance) > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingBalance), 0);

    const inventoryValue = inventoryItems
      .reduce((sum, item) => sum + (parseFloat(item.sellingPrice) * parseFloat(item.quantity)), 0);

    const basePrompt = `You are a friendly, experienced business mentor helping a small business owner. 
    
    Current Business Data:
    - Cash Inflow: ₹${totalCashInflow}
    - Cash Outflow: ₹${totalCashOutflow}  
    - Net Cash Flow: ₹${netCashFlow}
    - Total Sales: ₹${totalSales}
    - Total Expenses: ₹${totalExpenses}
    - Pending Receivables: ₹${pendingReceivables}
    - Pending Payables: ₹${pendingPayables}
    - Inventory Value: ₹${inventoryValue}
    - Number of Transactions: ${transactions.length}
    
    Speak in simple, encouraging language like a supportive mentor. Use everyday terms instead of business jargon. Be specific with numbers and actionable advice.`;

    switch (agentId) {
      case 'cash-flow-guardian':
        return `${basePrompt}
        
        As the Cash Flow Guardian, focus on:
        1. Current cash position and liquidity
        2. Receivables collection opportunities  
        3. Payment timing optimization
        4. Cash flow forecasting
        
        Provide 1-2 specific, actionable insights about cash management.`;

      case 'profit-maximizer':
        return `${basePrompt}
        
        As the Profit Maximizer, focus on:
        1. Profit margins and cost analysis
        2. Revenue optimization opportunities
        3. Expense reduction strategies
        4. Pricing recommendations
        
        Provide 1-2 specific insights about improving profitability.`;

      case 'sales-coach':
        return `${basePrompt}
        
        As the Sales Coach, focus on:
        1. Sales performance trends
        2. Customer behavior patterns
        3. Revenue growth opportunities
        4. Sales process improvements
        
        Provide 1-2 motivating insights about boosting sales.`;

      case 'efficiency-orchestrator':
        return `${basePrompt}
        
        As the Efficiency Orchestrator, focus on:
        1. Operational efficiency metrics
        2. Process optimization opportunities
        3. Resource utilization
        4. Workflow improvements
        
        Provide 1-2 practical insights about streamlining operations.`;

      case 'growth-catalyst':
        return `${basePrompt}
        
        As the Growth Catalyst, focus on:
        1. Growth opportunities and trends
        2. Market expansion possibilities
        3. Investment recommendations
        4. Strategic planning insights
        
        Provide 1-2 forward-looking insights about business growth.`;

      default:
        return basePrompt;
    }
  }

  async generateInsight(agentId: string, businessData: BusinessData): Promise<AIInsight> {
    try {
      const prompt = this.generateInsightPrompt(agentId, businessData);
      
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system", 
            content: "You are a friendly business mentor. Respond with exactly 1-2 specific, actionable insights in simple language. Keep each insight to 1-2 sentences. Focus on real numbers and practical next steps."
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
      
      // Determine priority based on data patterns
      let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      const netCashFlow = businessData.cashEntries
        .filter(entry => entry.type === 'inflow')
        .reduce((sum, entry) => sum + parseFloat(entry.amount), 0) -
        businessData.cashEntries
        .filter(entry => entry.type === 'outflow')
        .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
      
      if (netCashFlow < 0) priority = 'High';
      if (netCashFlow < -5000) priority = 'Critical';
      if (netCashFlow > 10000) priority = 'Low';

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
          `Cash Flow: ₹${netCashFlow}`,
          `Total Transactions: ${businessData.transactions.length}`,
          `Inventory Items: ${businessData.inventoryItems.length}`
        ]
      };
    } catch (error) {
      console.error('AI insight generation error:', error);
      
      // Return fallback insight based on data analysis
      return this.generateFallbackInsight(agentId, businessData);
    }
  }

  private generateFallbackInsight(agentId: string, businessData: BusinessData): AIInsight {
    const { cashEntries, inventoryItems } = businessData;
    
    const netCashFlow = cashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0) -
      cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

    let message = "Your business data is being analyzed for insights.";
    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';

    switch (agentId) {
      case 'cash-flow-guardian':
        if (netCashFlow > 0) {
          message = `Great work! You have a positive cash flow of ₹${netCashFlow}. Keep monitoring your receivables to maintain this healthy position.`;
          priority = 'Low';
        } else {
          message = `Your cash flow needs attention with a deficit of ₹${Math.abs(netCashFlow)}. Focus on collecting receivables and managing expenses.`;
          priority = 'High';
        }
        break;
      
      case 'profit-maximizer':
        message = `Review your expense categories to identify cost-saving opportunities. With ${cashEntries.length} transactions, there's room for optimization.`;
        break;
        
      case 'sales-coach':
        const salesEntries = cashEntries.filter(entry => entry.type === 'inflow');
        message = `You've recorded ${salesEntries.length} income transactions. Consider tracking customer patterns to boost repeat sales.`;
        break;
        
      case 'efficiency-orchestrator':
        message = `You have ${inventoryItems.length} inventory items to manage. Regular stock reviews can improve efficiency and reduce waste.`;
        break;
        
      case 'growth-catalyst':
        message = `Your business data shows activity across multiple areas. Consider analyzing your most profitable products for expansion opportunities.`;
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
        `Net Cash Flow: ₹${netCashFlow}`,
        `Total Entries: ${cashEntries.length}`,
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