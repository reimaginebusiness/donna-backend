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
    
    // Calculate key metrics in everyday language
    const totalMoneyIn = cashEntries
      .filter(entry => entry.type === 'inflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const totalMoneyOut = cashEntries
      .filter(entry => entry.type === 'outflow')
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const netMoney = totalMoneyIn - totalMoneyOut;
    
    const salesMoney = cashEntries
      .filter(entry => entry.type === 'inflow' && (entry.category === 'Sales' || entry.category === 'Revenue'))
      .reduce((sum, entry) => sum + parseFloat(entry.amount), 0);
    
    const moneyYetToReceive = creditEntries
      .filter(entry => entry.category === 'Collections' && parseFloat(entry.remainingBalance || '0') > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingBalance || '0'), 0);
    
    const moneyYouHaveToPay = creditEntries
      .filter(entry => entry.category === 'Bills' && parseFloat(entry.remainingBalance || '0') > 0)
      .reduce((sum, entry) => sum + parseFloat(entry.remainingBalance || '0'), 0);

    const stockWorth = inventoryItems
      .reduce((sum, item) => {
        const price = parseFloat(item.sellingPrice || item.price || '0');
        const quantity = parseFloat(item.quantity || item.stock || '0');
        return sum + (price * quantity);
      }, 0);

    const salesCount = transactions.filter(t => t.type === 'out').length;
    const profitPercent = totalMoneyIn > 0 ? ((netMoney / totalMoneyIn) * 100).toFixed(1) : '0';

    const friendlyData = `Your business situation right now:
    - Money coming in: ₹${totalMoneyIn}
    - Money going out: ₹${totalMoneyOut}  
    - What you made: ₹${netMoney} (that's ${profitPercent}% profit from sales after paying all costs)
    - Sales revenue: ₹${salesMoney}
    - Customers still owe you: ₹${moneyYetToReceive}
    - You still have to pay: ₹${moneyYouHaveToPay}
    - Your stock is worth: ₹${stockWorth}
    - Sales completed: ${salesCount}`;

    switch (agentId) {
      case 'cash-flow-guardian':
        return `${friendlyData}
        
        You're the caring Cash Flow Guardian! Focus on their money situation with encouragement:
        - If money is positive, celebrate! "Woohoo! You've got ₹X left after all expenses!"
        - If tight, be supportive: "I know money's been tight. Let's figure out some small steps to help."
        - Mention what customers owe them and what they need to pay
        - Give 1-2 encouraging sentences about their cash situation.`;

      case 'profit-maximizer':
        return `${friendlyData}
        
        You're the excited Profit Maximizer! Celebrate their profit percentage:
        - Start with "Hey! You just made ${profitPercent}% profit from your sales after paying all costs!"
        - If profit is good, say "That's amazing!" If low, say "Let's see how we can boost this!"
        - Give 1-2 enthusiastic sentences about improving their profit.`;

      case 'sales-coach':
        return `${friendlyData}
        
        You're the motivating Sales Coach! Focus on their sales achievements:
        - Celebrate their ${salesCount} sales: "Great job on completing ${salesCount} sales!"
        - Set friendly goals: "Want to try for 5 more sales next month? I think you can do it!"
        - Give 1-2 encouraging sentences about boosting sales.`;

      case 'efficiency-orchestrator':
        return `${friendlyData}
        
        You're the helpful Efficiency Orchestrator! Make their work easier:
        - Notice their daily work: "Here's what I noticed about your business today..."
        - Suggest simple improvements: "Here are 3 things to focus on today"
        - Give 1-2 practical sentences about making work smoother.`;

      case 'growth-catalyst':
        return `${friendlyData}
        
        You're the exciting Growth Catalyst! Show growth opportunities:
        - Get excited about potential: "I see some great opportunities for your business!"
        - Mention specific next steps they can take
        - Give 1-2 forward-looking sentences about business growth.`;

      default:
        return `${friendlyData}
        
        Give general encouraging business advice using everyday language.`;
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
      
      // Determine priority based on data patterns
      let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      const netMoney = businessData.cashEntries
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
          `Money you made: ₹${netMoney}`,
          `Total transactions: ${businessData.transactions.length}`,
          `Products in stock: ${businessData.inventoryItems.length}`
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