import OpenAI from "openai";
import { storage } from "./storage";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface GeneratedKPI {
  id: string;
  name: string;
  description: string;
  formula: string;
  currentValue: number;
  previousValue: number;
  target: number;
  trend: "up" | "down" | "stable";
  category: "financial" | "operational" | "customer" | "growth";
  priority: "high" | "medium" | "low";
  interpretation: string;
  recommendations: string[];
  dataSource: string[];
  createdAt: Date;
}

export interface GeneratedDashboard {
  id: string;
  title: string;
  description: string;
  kpis: GeneratedKPI[];
  layout: "grid" | "column" | "mixed";
  visualizations: {
    type: "chart" | "metric" | "gauge" | "table";
    kpiIds: string[];
    configuration: any;
  }[];
  insights: string[];
  createdAt: Date;
}

/**
 * Generate intelligent KPIs based on business data
 */
export async function generateIntelligentKPIs(dateRange?: { start: Date; end: Date }): Promise<GeneratedKPI[]> {
  try {
    // Gather business context
    const [items, allTransactions, allCashEntries, allCreditEntries, allBusinessDrivers] = await Promise.all([
      storage.getInventoryItems(),
      storage.getTransactions(),
      storage.getCashEntries(),
      storage.getCreditEntries(),
      storage.getBusinessDrivers()
    ]);

    // Default to current month vs previous month comparison
    const endDate = dateRange?.end || new Date();
    const startDate = dateRange?.start || new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    
    // Previous period for comparison
    const prevEndDate = new Date(startDate.getTime() - 1);
    const prevStartDate = new Date(prevEndDate.getFullYear(), prevEndDate.getMonth(), 1);

    // Filter data for current and previous periods
    const currentData = {
      cashEntries: allCashEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= startDate && entryDate <= endDate;
      }),
      creditEntries: allCreditEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= startDate && entryDate <= endDate;
      }),
      transactions: allTransactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || new Date());
        return txDate >= startDate && txDate <= endDate;
      })
    };

    const previousData = {
      cashEntries: allCashEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= prevStartDate && entryDate <= prevEndDate;
      }),
      creditEntries: allCreditEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= prevStartDate && entryDate <= prevEndDate;
      }),
      transactions: allTransactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || new Date());
        return txDate >= prevStartDate && txDate <= prevEndDate;
      })
    };

    // Calculate business metrics
    const businessContext = {
      current: calculateBusinessMetrics(currentData, items),
      previous: calculateBusinessMetrics(previousData, items),
      inventory: {
        totalItems: items.length,
        lowStockItems: items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock)).length,
        outOfStockItems: items.filter(item => parseFloat(item.currentStock) === 0).length,
        totalValue: items.reduce((sum, item) => sum + (parseFloat(item.currentStock) * parseFloat(item.unitPrice)), 0)
      },
      dateRange: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        prevStart: prevStartDate.toISOString(),
        prevEnd: prevEndDate.toISOString()
      }
    };

    const prompt = `You are an AI business intelligence specialist who creates meaningful KPIs for small businesses.
Based on this business data, generate 6-8 intelligent KPIs that would help track business performance.

Business Context:
${JSON.stringify(businessContext, null, 2)}

Create KPIs using this exact JSON format:

{
  "kpis": [
    {
      "name": "Monthly Revenue Growth",
      "description": "Month-over-month revenue growth percentage",
      "formula": "((Current Revenue - Previous Revenue) / Previous Revenue) * 100",
      "currentValue": 15.5,
      "previousValue": 12.3,
      "target": 20.0,
      "trend": "up",
      "category": "financial",
      "priority": "high",
      "interpretation": "Your revenue is growing nicely! This shows your business is expanding steadily.",
      "recommendations": ["Focus on your best-performing products", "Consider seasonal marketing"],
      "dataSource": ["cash_entries", "credit_entries"]
    }
  ]
}

Generate KPIs covering financial performance, operational efficiency, customer metrics, and growth indicators. Use warm, encouraging interpretation language. Include specific calculations based on the provided data. Return valid JSON format.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"kpis": []}');
    return (result.kpis || []).map((kpi: any) => ({
      ...kpi,
      id: `kpi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date()
    }));

  } catch (error) {
    console.error("Error generating intelligent KPIs:", error);
    return [];
  }
}

/**
 * Generate dynamic dashboard based on business needs
 */
export async function generateDynamicDashboard(focus?: string, dateRange?: { start: Date; end: Date }): Promise<GeneratedDashboard> {
  try {
    const kpis = await generateIntelligentKPIs(dateRange);
    
    const prompt = `You are a dashboard design specialist who creates intuitive business dashboards.
Based on these KPIs and business focus, design an optimal dashboard layout.

KPIs Available:
${JSON.stringify(kpis, null, 2)}

Business Focus: ${focus || "general business performance"}

Create a dashboard using this exact JSON structure:

{
  "title": "AI-Generated Business Dashboard",
  "description": "Dynamic dashboard focused on key business metrics",
  "layout": "mixed",
  "visualizations": [
    {
      "type": "chart",
      "kpiIds": ["kpi_id_1", "kpi_id_2"],
      "configuration": {
        "chartType": "line",
        "title": "Revenue Trends",
        "showTrend": true
      }
    },
    {
      "type": "metric",
      "kpiIds": ["kpi_id_3"],
      "configuration": {
        "size": "large",
        "showComparison": true
      }
    }
  ],
  "insights": [
    "Your dashboard shows strong performance in key areas",
    "Focus on the high-priority KPIs for maximum impact"
  ]
}

Design visualizations that best represent each KPI type. Include helpful insights about the dashboard. Return valid JSON format.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{"title": "Dashboard", "visualizations": [], "insights": []}');
    
    return {
      id: `dashboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: result.title || "AI-Generated Business Dashboard",
      description: result.description || "Dynamic dashboard focused on key business metrics",
      kpis,
      layout: result.layout || "mixed",
      visualizations: result.visualizations || [],
      insights: result.insights || [],
      createdAt: new Date()
    };

  } catch (error) {
    console.error("Error generating dynamic dashboard:", error);
    return {
      id: `dashboard_${Date.now()}`,
      title: "Business Dashboard",
      description: "Unable to generate AI dashboard at this time",
      kpis: await generateIntelligentKPIs(dateRange),
      layout: "grid",
      visualizations: [],
      insights: ["Please check your AI configuration and try again"],
      createdAt: new Date()
    };
  }
}

/**
 * Calculate business metrics for a given period
 */
function calculateBusinessMetrics(data: any, items: any[]) {
  const { cashEntries, creditEntries, transactions } = data;
  
  const salesFromCash = cashEntries
    .filter((entry: any) => entry.type === "inflow" && (entry.category === "Sales" || entry.category === "Revenue"))
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const salesFromCredit = creditEntries
    .filter((entry: any) => entry.category === "Sales")
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const totalSales = salesFromCash + salesFromCredit;

  const cogsFromCash = cashEntries
    .filter((entry: any) => entry.type === "outflow" && entry.category === "COGS")
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const cogsFromCredit = creditEntries
    .filter((entry: any) => entry.category === "Purchase")
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const totalCOGS = cogsFromCash + cogsFromCredit;
  const grossProfit = totalSales - totalCOGS;

  const totalInflow = cashEntries
    .filter((entry: any) => entry.type === "inflow")
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const totalOutflow = cashEntries
    .filter((entry: any) => entry.type === "outflow")
    .reduce((sum: number, entry: any) => sum + parseFloat(entry.amount), 0);

  const netCashFlow = totalInflow - totalOutflow;

  return {
    totalSales,
    totalCOGS,
    grossProfit,
    profitMargin: totalSales > 0 ? (grossProfit / totalSales) * 100 : 0,
    netCashFlow,
    transactionCount: transactions.length,
    averageTransactionValue: transactions.length > 0 ? totalSales / transactions.length : 0,
    creditSales: salesFromCredit,
    cashSales: salesFromCash,
    outstandingCredits: creditEntries.filter((entry: any) => !entry.isSettled).length
  };
}