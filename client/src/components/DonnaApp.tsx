import { useState } from "react";
import { AgentDashboard } from "./AgentDashboard";
import { DailyEntries } from "./DailyEntries";
import { StockTracker } from "./StockTracker";
import { CashPulse } from "./CashPulse";
import { ProfitLens } from "./ProfitLens";
import { BusinessDrivers } from "./BusinessDrivers";
import { CreditManager } from "./CreditManager";
import { ChatBotToggle } from "./ChatBot";
import { Button } from "@/components/ui/button";
import { Bot, Edit, Package, TrendingUp, BarChart3, Gauge, CreditCard } from "lucide-react";

type TabType = "agent" | "daily-entries" | "stock-tracker" | "cash-pulse" | "profit-lens" | "business-drivers" | "credit-manager";

export function DonnaApp() {
  const [activeTab, setActiveTab] = useState<TabType>("agent");

  const tabs = [
    { id: "agent", label: "Agent Dashboard", icon: Bot },
    { id: "daily-entries", label: "Daily Entries", icon: Edit },
    { id: "stock-tracker", label: "Stock Tracker", icon: Package },
    { id: "cash-pulse", label: "Cash Pulse", icon: TrendingUp },
    { id: "profit-lens", label: "Profit Lens", icon: BarChart3 },
    { id: "business-drivers", label: "Business Drivers", icon: Gauge },
    { id: "credit-manager", label: "Credit Manager", icon: CreditCard },
  ] as const;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">The Donna</h1>
          <p className="text-xl text-slate-600">Reimagine business</p>
        </div>

        {/* Navigation */}
        <nav className="flex flex-wrap gap-1 bg-white rounded-xl p-1 border mb-8 shadow-sm">
          {tabs.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant={activeTab === id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(id as TabType)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === id
                  ? "bg-primary text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {label}
            </Button>
          ))}
        </nav>

        {/* Content */}
        <div className="bg-white rounded-xl shadow-sm border">
          {activeTab === "agent" && <AgentDashboard />}
          {activeTab === "daily-entries" && <DailyEntries />}
          {activeTab === "stock-tracker" && <StockTracker />}
          {activeTab === "cash-pulse" && <CashPulse />}
          {activeTab === "profit-lens" && <ProfitLens />}
          {activeTab === "business-drivers" && <BusinessDrivers />}
          {activeTab === "credit-manager" && <CreditManager />}
        </div>
      </div>
      
      {/* ChatGPT Chat Bot */}
      <ChatBotToggle />
    </div>
  );
}
