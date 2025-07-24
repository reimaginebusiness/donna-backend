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
import { AccountSettings } from "./AccountSettings";
import UserManagement from "./UserManagement";
import PasswordChange from "./PasswordChange";
import RaiseTicket from "./RaiseTicket";

type TabType = "agent" | "daily-entries" | "stock-tracker" | "cash-pulse" | "profit-lens" | "business-drivers" | "generative-insights" | "ai-dashboards" | "admin-panel" | "ai-testing" | "account-settings";

export function DonnaApp() {
  const { user, logoutMutation, isLoading } = useAuth();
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

  // Production-ready: Remove debug logging for cleaner console
  // Debug logs removed for deployment

  // Don't render tabs until user data is fully loaded
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading user data...</p>
        </div>
      </div>
    );
  }

  // Set initial tab to first accessible tab
  const accessibleTabs = tabs.map(tab => tab.id);
  if (!accessibleTabs.includes(activeTab) && accessibleTabs.length > 0) {
    setActiveTab(accessibleTabs[0] as TabType);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-2 md:px-4 py-4 md:py-8 max-w-7xl">
        {/* Company-Branded Header - Mobile Responsive */}
        <div className="mb-6 md:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Company Branding Section */}
          <div className="flex items-center gap-3 md:gap-4">
            {user?.companyLogo && (
              <div className="w-12 h-12 md:w-16 md:h-16 bg-black rounded-full flex items-center justify-center flex-shrink-0">
                <img
                  src={user.companyLogo}
                  alt="Company logo"
                  className="w-8 h-8 md:w-12 md:h-12 object-contain"
                />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl md:text-3xl font-bold text-slate-900 truncate">
                {user?.companyName || "The Donna"}
              </h1>
              <p className="text-xs md:text-sm text-slate-600">
                {user?.companyName ? "Powered by The Donna" : "Reimagine business"}
              </p>
            </div>
          </div>

          {/* Settings Dropdown */}
          <div className="flex items-center gap-2 md:gap-4 self-end sm:self-auto">
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm">
                    <Settings className="h-3 w-3 md:h-4 md:w-4" />
                    <span className="hidden sm:inline">Settings</span>
                    <ChevronDown className="h-3 w-3 md:h-4 md:w-4" />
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
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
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
                    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto mx-4">
                      <PasswordChange onClose={() => setPasswordChangeOpen(false)} />
                    </DialogContent>
                  </Dialog>
                  
                  <DropdownMenuItem onClick={() => setActiveTab("account-settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Account Settings
                  </DropdownMenuItem>
                  
                  <Dialog open={brandingDialogOpen} onOpenChange={setBrandingDialogOpen}>
                    <DialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Building2 className="mr-2 h-4 w-4" />
                        Company Branding
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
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
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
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

        {/* Navigation - Mobile Responsive with Horizontal Scroll */}
        <nav className="bg-white rounded-xl p-1 border mb-6 md:mb-8 shadow-sm">
          {/* Show total tabs count for admin users */}
          {user?.role === "admin" && (
            <div className="text-xs text-slate-500 px-2 pb-1">
              Showing {tabs.length} features • Scroll right to see all tabs →
            </div>
          )}
          <div className="flex gap-1 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
            {tabs.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={activeTab === id ? "default" : "ghost"}
                size="sm"
                onClick={() => setActiveTab(id as TabType)}
                className={`flex-shrink-0 px-2 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-all duration-200 ${
                  activeTab === id
                    ? "bg-primary text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                } ${(id === "admin-panel" || id === "ai-testing") ? "border-2 border-orange-300" : ""}`}
              >
                <Icon className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2 flex-shrink-0" />
                <span className="whitespace-nowrap text-xs md:text-sm">{label}</span>
              </Button>
            ))}
          </div>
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
          
          {activeTab === "account-settings" && (
            <AccountSettings user={user!} />
          )}
        </div>
      </div>
      
      {/* ChatGPT Chat Bot */}
      <ChatBotToggle dateRange={currentDateRange} />
    </div>
  );
}
