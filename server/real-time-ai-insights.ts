import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface RealTimeBusinessData {
  cashEntries: any[];
  creditEntries: any[];
  inventoryItems: any[];
  transactions: any[];
  dateRange: { start: Date; end: Date };
}

export interface CategorizedInsight {
  id: string;
  agentId: string;
  title: string;
  message: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  category: 'reminder' | 'notification' | 'actionable';
  actionable: boolean;
  recommendations: string[];
  confidence: number;
  timestamp: string;
  dataPoints: string[];
}

class RealTimeAIAnalyzer {
  private analyzeBusinessHealth(data: RealTimeBusinessData) {
    const { cashEntries, creditEntries, inventoryItems, dateRange } = data;
    const now = new Date();
    const currentMonth = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    const daysInPeriod = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
    const periodDescription = daysInPeriod <= 7 ? 'this week' : daysInPeriod <= 31 ? 'this month' : `the last ${daysInPeriod} days`;

    // Calculate real business metrics
    const cashSales = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') > 0 && entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const creditSales = creditEntries
      .filter(entry => entry.category === "Sales")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalSales = cashSales + creditSales;
    
    const currentCashFlow = cashEntries.reduce((sum, entry) => {
      const amount = parseFloat(entry.amount?.toString() || '0');
      return entry.type === 'inflow' ? sum + amount : sum - Math.abs(amount);
    }, 0);
    
    const lowStockItems = inventoryItems.filter(item => {
      const quantity = parseFloat(item.quantity?.toString() || '0');
      const minStock = parseFloat(item.minStockLevel?.toString() || '5');
      return quantity <= minStock;
    });

    // Calculate profit margin
    const cashCOGS = cashEntries
      .filter(entry => parseFloat(entry.amount?.toString() || '0') < 0 && entry.category === "COGS")
      .reduce((sum, entry) => sum + Math.abs(parseFloat(entry.amount?.toString() || '0')), 0);
    
    const creditCOGS = creditEntries
      .filter(entry => entry.category === "COGS")
      .reduce((sum, entry) => sum + parseFloat(entry.amount?.toString() || '0'), 0);
    
    const totalCOGS = cashCOGS + creditCOGS;
    const profitMargin = totalSales > 0 ? ((totalSales - totalCOGS) / totalSales) * 100 : 0;

    return {
      currentCashFlow,
      totalSales,
      profitMargin,
      lowStockItems,
      periodDescription,
      currentMonth,
      dataContext: {
        cashSales,
        creditSales,
        totalCOGS,
        inventoryCount: inventoryItems.length,
        transactionCount: cashEntries.length
      }
    };
  }

  private categorizeInsight(metrics: any): 'reminder' | 'notification' | 'actionable' {
    const { currentCashFlow, profitMargin, lowStockItems } = metrics;
    
    // REMINDERS - Issues that need attention
    if (currentCashFlow < 5000 || profitMargin < 15 || lowStockItems.length > 3) {
      return 'reminder';
    }
    
    // NOTIFICATIONS - Celebrations and achievements
    if (currentCashFlow > 10000 || profitMargin > 20) {
      return 'notification';
    }
    
    // ACTIONABLE - Strategic recommendations
    return 'actionable';
  }

  private async generateCategorizedInsight(agentId: string, data: RealTimeBusinessData): Promise<CategorizedInsight> {
    const metrics = this.analyzeBusinessHealth(data);
    const category = this.categorizeInsight(metrics);
    
    // Create context-aware prompts based on real-time analysis
    const contextPrompt = this.createContextPrompt(agentId, metrics, category);
    
    try {
      if (!process.env.OPENAI_API_KEY) {
        return this.generateFallbackInsight(agentId, metrics, category);
      }

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a warm, caring AI business advisor who speaks like a proud parent. Use terms like "sweetheart", "dear", "my precious". Be specific with numbers and provide encouraging, actionable advice.'
          },
          {
            role: 'user',
            content: contextPrompt
          }
        ],
        max_tokens: 250,
        temperature: 0.7,
      });

      const message = response.choices[0]?.message?.content || '';
      
      return {
        id: `${agentId}-${Date.now()}`,
        agentId,
        title: `${this.getAgentName(agentId)} - ${category.charAt(0).toUpperCase() + category.slice(1)}`,
        message,
        priority: this.determinePriority(metrics, category),
        category,
        actionable: true,
        recommendations: this.generateRecommendations(agentId, metrics),
        confidence: 0.85,
        timestamp: new Date().toISOString(),
        dataPoints: this.createDataPoints(metrics)
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      return this.generateFallbackInsight(agentId, metrics, category);
    }
  }

  private createContextPrompt(agentId: string, metrics: any, category: string): string {
    const { currentCashFlow, totalSales, profitMargin, lowStockItems, periodDescription, dataContext } = metrics;
    
    const roleContext = {
      'cash-flow-guardian': 'Money Helper - Focus on cash flow, collections, and payment management',
      'profit-maximizer': 'Profit Coach - Focus on margins, costs, and profitability optimization',
      'sales-coach': 'Sales Friend - Focus on sales growth, customer relationships, and revenue',
      'efficiency-orchestrator': 'Time Saver - Focus on operations, inventory, and efficiency',
      'growth-catalyst': 'Growth Buddy - Focus on expansion, scaling, and business growth'
    };

    const categoryInstructions = {
      'reminder': 'Provide gentle alerts about concerns that need attention. Be caring but clear about issues.',
      'notification': 'Celebrate achievements and positive metrics with genuine parental pride and encouragement.',
      'actionable': 'Give strategic CFO-level advice and specific recommendations for improvement.'
    };

    return `You are the ${roleContext[agentId] || 'Business Advisor'}.

CURRENT BUSINESS CONTEXT (${periodDescription}):
- Cash Flow: ₹${currentCashFlow.toLocaleString()} (${currentCashFlow >= 10000 ? 'Excellent' : currentCashFlow >= 5000 ? 'Good' : 'Needs Attention'})
- Total Sales: ₹${totalSales.toLocaleString()} 
- Profit Margin: ${profitMargin.toFixed(1)}% (${profitMargin >= 20 ? 'Excellent' : profitMargin >= 15 ? 'Good' : 'Needs Improvement'})
- Stock Alerts: ${lowStockItems.length} items need reordering
- Activity: ${dataContext.transactionCount} transactions, ${dataContext.inventoryCount} inventory items

TASK: ${categoryInstructions[category]}

Requirements:
1. Use specific numbers from the context above
2. Speak like a caring parent with terms like "sweetheart", "dear", "my precious"
3. Keep to 2-3 sentences maximum
4. Be encouraging while being specific about the metrics
5. ${category === 'reminder' ? 'Focus on what needs attention and gentle guidance' : ''}
6. ${category === 'notification' ? 'Celebrate the achievement with genuine pride and encouragement' : ''}
7. ${category === 'actionable' ? 'Provide specific, actionable CFO-level recommendations' : ''}

Write a warm, parent-like message:`;
  }

  private getAgentName(agentId: string): string {
    const names = {
      'cash-flow-guardian': 'Money Helper',
      'profit-maximizer': 'Profit Coach',
      'sales-coach': 'Sales Friend',
      'efficiency-orchestrator': 'Time Saver',
      'growth-catalyst': 'Growth Buddy'
    };
    return names[agentId] || 'Business Advisor';
  }

  private determinePriority(metrics: any, category: string): 'Low' | 'Medium' | 'High' | 'Critical' {
    const { currentCashFlow, profitMargin, lowStockItems } = metrics;
    
    if (category === 'reminder') {
      if (currentCashFlow < 1000 || profitMargin < 5) return 'Critical';
      if (currentCashFlow < 3000 || profitMargin < 10 || lowStockItems.length > 5) return 'High';
      return 'Medium';
    }
    
    if (category === 'notification') {
      if (currentCashFlow > 20000 || profitMargin > 30) return 'High';
      return 'Medium';
    }
    
    return 'Low'; // actionable insights
  }

  private generateRecommendations(agentId: string, metrics: any): string[] {
    const { currentCashFlow, profitMargin, lowStockItems } = metrics;
    const recommendations = [];

    switch (agentId) {
      case 'cash-flow-guardian':
        if (currentCashFlow < 5000) recommendations.push('Focus on collecting outstanding payments');
        if (lowStockItems.length > 0) recommendations.push('Reorder low stock items to maintain sales');
        recommendations.push('Monitor daily cash flow trends');
        break;
      case 'profit-maximizer':
        if (profitMargin < 15) recommendations.push('Review pricing strategy and cost structure');
        recommendations.push('Identify high-margin products to promote');
        break;
      case 'sales-coach':
        recommendations.push('Focus on customer retention and repeat sales');
        if (metrics.totalSales > 0) recommendations.push('Analyze top-performing products');
        break;
      case 'efficiency-orchestrator':
        if (lowStockItems.length > 0) recommendations.push('Implement inventory reorder alerts');
        recommendations.push('Streamline operational processes');
        break;
      case 'growth-catalyst':
        if (currentCashFlow > 10000) recommendations.push('Consider expanding product range');
        recommendations.push('Explore new market opportunities');
        break;
    }

    return recommendations.slice(0, 3); // Limit to 3 recommendations
  }

  private createDataPoints(metrics: any): string[] {
    const { currentCashFlow, totalSales, profitMargin, dataContext } = metrics;
    return [
      `Current Cash Flow: ₹${currentCashFlow.toLocaleString()}`,
      `Total Sales: ₹${totalSales.toLocaleString()}`,
      `Profit Margin: ${profitMargin.toFixed(1)}%`,
      `Transactions: ${dataContext.transactionCount}`,
      `Inventory Items: ${dataContext.inventoryCount}`
    ];
  }

  private generateFallbackInsight(agentId: string, metrics: any, category: string): CategorizedInsight {
    const agentName = this.getAgentName(agentId);
    const { currentCashFlow, totalSales, profitMargin, lowStockItems } = metrics;
    
    let message = '';
    switch (category) {
      case 'reminder':
        message = `Dear, I notice we need to focus on a few things. Your cash flow of ₹${currentCashFlow.toLocaleString()} could use some attention, and ${lowStockItems.length} items need reordering. Let's work together to improve these areas, sweetheart!`;
        break;
      case 'notification':
        message = `Oh my dear, I'm so proud of your business performance! Your cash flow of ₹${currentCashFlow.toLocaleString()} and ${profitMargin.toFixed(1)}% profit margin are wonderful achievements. Keep up the excellent work, my precious!`;
        break;
      case 'actionable':
        message = `Sweetheart, with ₹${totalSales.toLocaleString()} in sales and ${profitMargin.toFixed(1)}% margins, you're doing well! Let's focus on optimizing your operations and exploring growth opportunities to take your business to the next level.`;
        break;
    }

    return {
      id: `${agentId}-fallback-${Date.now()}`,
      agentId,
      title: `${agentName} Analysis`,
      message,
      priority: this.determinePriority(metrics, category),
      category,
      actionable: true,
      recommendations: this.generateRecommendations(agentId, metrics),
      confidence: 0.75,
      timestamp: new Date().toISOString(),
      dataPoints: this.createDataPoints(metrics)
    };
  }

  async generateAllCategorizedInsights(businessData: RealTimeBusinessData): Promise<CategorizedInsight[]> {
    const agentIds = ['cash-flow-guardian', 'profit-maximizer', 'sales-coach', 'efficiency-orchestrator', 'growth-catalyst'];
    
    const insights = await Promise.all(
      agentIds.map(agentId => this.generateCategorizedInsight(agentId, businessData))
    );

    return insights.filter(insight => insight !== null);
  }
}

export const realTimeAIAnalyzer = new RealTimeAIAnalyzer();