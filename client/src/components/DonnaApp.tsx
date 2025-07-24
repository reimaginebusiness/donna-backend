import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useFeatureAccess } from "@/hooks/use-feature-access";
import { AgentDashboard } from "./AgentDashboard";
import { DailyEntries } from "./DailyEntries";
import { StockTracker } from "./StockTracker";
import { CashPulse } from "./CashPulse";
import { ProfitLens } from "./ProfitLens";
import { BusinessDrivers } from "./BusinessDrivers";
import { GenerativeAIHub } from "./GenerativeAIHub";
import { AIDashboardBuilder } from "./AIDashboardBuilder";
import { ChatBotToggle } from "./ChatBot";
import AdminPanel from "./AdminPanel";
import AIAgentTesting from "./AIAgentTesting";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Bot, Edit, Package, TrendingUp, BarChart3, Gauge, Sparkles, Target, User, LogOut, Settings, TestTube, Shield, Building2, ChevronDown, UserPlus, Key, MessageSquare } from "lucide-react";
import { CompanyBrandingSettings } from "./CompanyBrandingSettings";
import UserManagement from "./UserManagement";
import PasswordChange from "./PasswordChange";
import RaiseTicket from "./RaiseTicket";

type TabType = "agent" | "daily-entries" | "stock-tracker" | "cash-pulse" | "profit-lens" | "business-drivers" | "generative-insights" | "ai-dashboards" | "admin-panel" | "ai-testing";

export function DonnaApp() {
  const { user, logoutMutation } = useAuth();
  const { hasFeatureAccess, getAccessibleFeatures } = useFeatureAccess();
  const [activeTab, setActiveTab] = useState<TabType>("daily-entries");
  const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date }>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
  });
  const [brandingDialogOpen, setBrandingDialogOpen] = useState(false);
  const [userManagementOpen, setUserManagementOpen] = useState(false);
  const [passwordChangeOpen, setPasswordChangeOpen] = useState(false);
  const [ticketRaiseOpen, setTicketRaiseOpen] = useState(false);

  // Handle date range changes from child components
  const handleDateRangeChange = (dateRange: { start: Date; end: Date }) => {
    setCurrentDateRange(dateRange);
  };

  const allTabs = [
    { id: "daily-entries", feature: "daily_entries" as const, label: "Daily Entries", icon: Edit },
    { id: "stock-tracker", feature: "stock_tracker" as const, label: "Stock Tracker", icon: Package },
    { id: "cash-pulse", feature: "cash_pulse" as const, label: "Cash Pulse", icon: TrendingUp },
    { id: "profit-lens", feature: "profit_lens" as const, label: "Profit Lens", icon: BarChart3 },
    { id: "business-drivers", feature: "business_drivers" as const, label: "Business Drivers", icon: Gauge },
    { id: "agent", feature: "agent_dashboard" as const, label: "Finance Agent", icon: Bot },
    { id: "generative-insights", feature: "generative_ai" as const, label: "Generative AI", icon: Sparkles },
    { id: "ai-dashboards", feature: "ai_dashboards" as const, label: "AI Dashboards", icon: Target },
    { id: "admin-panel", feature: "admin_panel" as const, label: "Admin Panel", icon: Shield },
    { id: "ai-testing", feature: "ai_testing" as const, label: "AI Testing", icon: TestTube },
  ] as const;

  // Filter tabs based on user's feature access
  const tabs = allTabs.filter(tab => hasFeatureAccess(tab.feature));

  // Set initial tab to first accessible tab
  const accessibleTabs = tabs.map(tab => tab.id);
  if (!accessibleTabs.includes(activeTab) && accessibleTabs.length > 0) {
    setActiveTab(accessibleTabs[0] as TabType);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Company-Branded Header */}
        <div className="mb-8 flex items-center justify-between">
          {/* Company Branding Section */}
          <div className="flex items-center gap-4">
            {user?.companyLogo && (
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center">
                <img
                  src={user.companyLogo}
                  alt="Company logo"
                  className="w-12 h-12 object-contain"
                />
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {user?.companyName || "The Donna"}
              </h1>
              <p className="text-sm text-slate-600">
                {user?.companyName ? "Powered by The Donna" : "Reimagine business"}
              </p>
            </div>
          </div>

          {/* Settings Dropdown */}
          <div className="flex items-center gap-4">
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Settings
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Account Settings</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  <Dialog open={userManagementOpen} onOpenChange={setUserManagementOpen}>
                    <DialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add Users
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <UserManagement onClose={() => setUserManagementOpen(false)} />
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={passwordChangeOpen} onOpenChange={setPasswordChangeOpen}>
                    <DialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Key className="mr-2 h-4 w-4" />
                        Change Password
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <PasswordChange onClose={() => setPasswordChangeOpen(false)} />
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={brandingDialogOpen} onOpenChange={setBrandingDialogOpen}>
                    <DialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Building2 className="mr-2 h-4 w-4" />
                        Account Settings
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <CompanyBrandingSettings onClose={() => setBrandingDialogOpen(false)} />
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={ticketRaiseOpen} onOpenChange={setTicketRaiseOpen}>
                    <DialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <MessageSquare className="mr-2 h-4 w-4" />
                        Raise Ticket
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <RaiseTicket onClose={() => setTicketRaiseOpen(false)} />
                    </DialogContent>
                  </Dialog>
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem 
                    onClick={() => logoutMutation.mutate()}
                    disabled={logoutMutation.isPending}
                    className="text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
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
        <div className={activeTab === "generative-insights" || activeTab === "ai-dashboards" ? "" : "bg-white rounded-xl shadow-sm border"}>
          {activeTab === "agent" && hasFeatureAccess("agent_dashboard") && <AgentDashboard onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "daily-entries" && hasFeatureAccess("daily_entries") && <DailyEntries onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "stock-tracker" && hasFeatureAccess("stock_tracker") && <StockTracker onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "cash-pulse" && hasFeatureAccess("cash_pulse") && <CashPulse onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "profit-lens" && hasFeatureAccess("profit_lens") && <ProfitLens onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "business-drivers" && hasFeatureAccess("business_drivers") && <BusinessDrivers onDateRangeChange={handleDateRangeChange} />}
          {activeTab === "generative-insights" && hasFeatureAccess("generative_ai") && <GenerativeAIHub />}
          {activeTab === "ai-dashboards" && hasFeatureAccess("ai_dashboards") && <AIDashboardBuilder />}

          {activeTab === "admin-panel" && hasFeatureAccess("admin_panel") && (
            <AdminPanel />
          )}

          {activeTab === "ai-testing" && hasFeatureAccess("ai_testing") && (
            <AIAgentTesting />
          )}
        </div>
      </div>
      
      {/* ChatGPT Chat Bot */}
      <ChatBotToggle dateRange={currentDateRange} />
    </div>
  );
}
