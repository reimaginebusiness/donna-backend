import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions, useFeatureAccess, useBusinessPermissions } from "@/hooks/use-permissions";
import { useSessionTimeout } from "@/hooks/use-session-timeout";
import { PermissionGuard, ReadOnlyNotice, LimitedAccessNotice } from "./PermissionGuard";
import { RealTimeSync } from "./RealTimeSync";
import { FourAgentsDashboard } from "./FourAgentsDashboard";
import { DailyEntries } from "./DailyEntries";
import { StockTracker } from "./StockTracker";
import { CashPulse } from "./CashPulse";
import { ProfitLens } from "./ProfitLens";
import { BusinessDrivers } from "./BusinessDrivers";
import { GenerativeAIHub } from "./GenerativeAIHub";
import { AIDashboardBuilder } from "./AIDashboardBuilder";
import { ExecutiveDashboard } from "./ExecutiveDashboard";
import { ChatBotToggle } from "./ChatBot";
import AdminPanel from "./AdminPanel";
import AIAgentTesting from "./AIAgentTesting";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
// Removed DropdownMenu imports - replaced with simple HTML dropdown
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Bot, Edit, Package, TrendingUp, BarChart3, Gauge, Sparkles, Target, User, LogOut, Settings, TestTube, Shield, ChevronDown, UserPlus, MessageSquare, Crown } from "lucide-react";
import { AccountSettings } from "./AccountSettings";
import UserManagement from "./UserManagement";
import RaiseTicket from "./RaiseTicket";
import { StaffManagement } from "./StaffManagement";

type TabType = "agent" | "daily-entries" | "stock-tracker" | "cash-pulse" | "profit-lens" | "business-drivers" | "ai-dashboards" | "executive-dashboard" | "generative-insights" | "admin-panel" | "ai-testing" | "account-settings" | "staff-management";

export function DonnaApp() {
  const { user, logoutMutation, isLoading } = useAuth();
  const permissions = usePermissions();
  const businessPerms = useBusinessPermissions();
  const { extendSession } = useSessionTimeout();
  const featureAccess = useFeatureAccess("daily-entries"); // Will be dynamic
  const [activeTab, setActiveTab] = useState<TabType>("daily-entries");
  const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date }>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
  });
  const [userManagementOpen, setUserManagementOpen] = useState(false);
  const [ticketRaiseOpen, setTicketRaiseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Handle date range changes from child components
  const handleDateRangeChange = (dateRange: { start: Date; end: Date }) => {
    setCurrentDateRange(dateRange);
  };

  const allTabs = [
    { 
      id: "daily-entries", 
      feature: "daily-entries" as const, 
      label: "Daily Entries", 
      icon: Edit,
      roles: ['admin', 'owner', 'staff'] // All can access
    },
    { 
      id: "stock-tracker", 
      feature: "stock-tracker" as const, 
      label: "Stock Tracker", 
      icon: Package,
      roles: ['admin', 'owner', 'staff'] // All can access
    },
    { 
      id: "cash-pulse", 
      feature: "cash-pulse" as const, 
      label: "Cash Pulse", 
      icon: TrendingUp,
      roles: ['admin', 'owner', 'staff'] // All can view
    },
    { 
      id: "profit-lens", 
      feature: "profit-lens" as const, 
      label: "Profit Lens", 
      icon: BarChart3,
      roles: ['admin', 'owner'] // Owner only
    },
    { 
      id: "business-drivers", 
      feature: "business-drivers" as const, 
      label: "Business Drivers", 
      icon: Gauge,
      roles: ['admin', 'owner'] // Owner only
    },
    { 
      id: "executive-dashboard", 
      feature: "executive-dashboard" as const, 
      label: "Executive", 
      icon: Target,
      roles: ['admin', 'owner'] // Owner only
    },
    { 
      id: "agent", 
      feature: "agent-dashboard" as const, 
      label: "Finance Agent", 
      icon: Bot,
      roles: ['admin', 'owner', 'staff'] // All can access AI help
    },
    { 
      id: "ai-dashboards", 
      feature: "ai-insights" as const, 
      label: "AI Dashboards", 
      icon: Target,
      roles: ['admin', 'owner'] // Owner only
    },
    { 
      id: "admin-panel", 
      feature: "admin-panel" as const, 
      label: "Admin Panel", 
      icon: Shield,
      roles: ['admin'] // Admin only (you as SaaS provider)
    },
    { 
      id: "ai-testing", 
      feature: "ai-insights" as const, 
      label: "AI Testing", 
      icon: TestTube,
      roles: ['admin'] // Admin only
    },
  ] as const;

  // Filter tabs based on user's feature permissions (no role restriction for staff with individual access)
  const tabs = allTabs.filter(tab => 
    permissions.hasFeatureAccess(tab.feature)
  );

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

  // Set initial tab to first accessible tab (excluding account-settings which is handled separately)
  const accessibleTabs = tabs.map(tab => tab.id);
  if (!accessibleTabs.includes(activeTab as any) && activeTab !== "account-settings" && accessibleTabs.length > 0) {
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
              <div className="relative">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex items-center gap-1 md:gap-2 text-xs md:text-sm"
                  onClick={() => setSettingsOpen(!settingsOpen)}
                >
                  <Settings className="h-3 w-3 md:h-4 md:w-4" />
                  <span className="hidden sm:inline">Settings</span>
                  <ChevronDown className="h-3 w-3 md:h-4 md:w-4" />
                </Button>
                
                {settingsOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white border rounded-lg shadow-lg z-50">
                    <div className="p-2">
                      <div className="px-2 py-1 text-sm font-medium text-slate-700 border-b border-slate-200 mb-2">
                        Account Settings
                      </div>
                      
                      {/* Owner-only features */}
                      {permissions.isOwner && (
                        <>
                          <button
                            onClick={() => {
                              setActiveTab("staff-management");
                              setSettingsOpen(false);
                            }}
                            className="w-full flex items-center px-2 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded"
                          >
                            <UserPlus className="mr-2 h-4 w-4" />
                            Staff Management
                          </button>
                          
                          <div className="border-t border-slate-200 my-2"></div>
                        </>
                      )}

                      {/* Admin-only features */}
                      {permissions.isAdmin && (
                        <>
                          <button
                            onClick={() => {
                              setUserManagementOpen(true);
                              setSettingsOpen(false);
                            }}
                            className="w-full flex items-center px-2 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded"
                          >
                            <UserPlus className="mr-2 h-4 w-4" />
                            Add Users
                          </button>
                          
                          <button
                            onClick={() => {
                              setTicketRaiseOpen(true);
                              setSettingsOpen(false);
                            }}
                            className="w-full flex items-center px-2 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded"
                          >
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Raise Ticket
                          </button>
                          
                          <div className="border-t border-slate-200 my-2"></div>
                        </>
                      )}
                      
                      {/* Available to all users */}
                      <button
                        onClick={() => {
                          setActiveTab("account-settings");
                          setSettingsOpen(false);
                        }}
                        className="w-full flex items-center px-2 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded"
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        Account Settings
                      </button>
                      
                      <div className="border-t border-slate-200 my-2"></div>
                      
                      <button
                        onClick={() => {
                          logoutMutation.mutate();
                          setSettingsOpen(false);
                        }}
                        disabled={logoutMutation.isPending}
                        className="w-full flex items-center px-2 py-2 text-sm text-red-600 hover:bg-red-50 rounded"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Click outside to close dropdown */}
                {settingsOpen && (
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setSettingsOpen(false)}
                  />
                )}

                {/* Dialog components for admin features */}
                <Dialog open={userManagementOpen} onOpenChange={setUserManagementOpen}>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
                    <UserManagement onClose={() => setUserManagementOpen(false)} />
                  </DialogContent>
                </Dialog>
                
                <Dialog open={ticketRaiseOpen} onOpenChange={setTicketRaiseOpen}>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
                    <RaiseTicket onClose={() => setTicketRaiseOpen(false)} />
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>
        </div>

        {/* Navigation - Mobile Responsive with Horizontal Scroll */}
        <nav className="bg-white rounded-xl p-1 border mb-6 md:mb-8 shadow-sm">
          {/* Show total tabs count for admin users */}
          {permissions.isAdmin && (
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

        {/* Role-based Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge 
              variant={permissions.isOwner ? "default" : permissions.isStaff ? "secondary" : "outline"}
              className="flex items-center gap-1"
            >
              {permissions.isOwner && <Crown className="h-3 w-3" />}
              {permissions.isStaff && <User className="h-3 w-3" />}
              {permissions.isAdmin && <Shield className="h-3 w-3" />}
              {permissions.isOwner ? "Business Owner" : permissions.isStaff ? "Staff Member" : permissions.isAdmin ? "System Admin" : "User"}
            </Badge>
            {businessPerms.companyName && (
              <span className="text-sm text-gray-600">• {businessPerms.companyName}</span>
            )}
          </div>
          <RealTimeSync />
        </div>

        {/* Content */}
        <div className={activeTab === "generative-insights" || activeTab === "ai-dashboards" ? "" : "bg-white rounded-xl shadow-sm border"}>
          {activeTab === "agent" && (
            <PermissionGuard feature="agent-dashboard" allowStaff>
              <FourAgentsDashboard onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "daily-entries" && (
            <PermissionGuard feature="daily-entries" allowStaff>
              {permissions.getFeatureAccess("daily-entries") === "limited" && (
                <LimitedAccessNotice 
                  feature="daily-entries" 
                  limitations="You can add entries but have limited viewing permissions." 
                />
              )}
              <DailyEntries onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "stock-tracker" && (
            <PermissionGuard feature="stock-tracker" allowStaff>
              {permissions.getFeatureAccess("stock-tracker") === "read-only" && (
                <ReadOnlyNotice feature="stock-tracker" />
              )}
              <StockTracker onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "cash-pulse" && (
            <PermissionGuard feature="cash-pulse" allowStaff>
              {permissions.getFeatureAccess("cash-pulse") === "read-only" && (
                <ReadOnlyNotice feature="cash-pulse" />
              )}
              <CashPulse onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "profit-lens" && (
            <PermissionGuard feature="profit-lens">
              <ProfitLens onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "business-drivers" && (
            <PermissionGuard feature="business-drivers">
              <BusinessDrivers onDateRangeChange={handleDateRangeChange} />
            </PermissionGuard>
          )}
          {activeTab === "executive-dashboard" && (
            <PermissionGuard feature="executive-dashboard">
              <div className="p-6">
                <ExecutiveDashboard />
              </div>
            </PermissionGuard>
          )}
          {activeTab === "generative-insights" && (
            <PermissionGuard feature="ai-insights" requireOwner>
              <GenerativeAIHub />
            </PermissionGuard>
          )}
          {activeTab === "ai-dashboards" && (
            <PermissionGuard feature="ai-insights" requireOwner>
              <AIDashboardBuilder />
            </PermissionGuard>
          )}

          {activeTab === "admin-panel" && (
            <PermissionGuard permission="canManageSystem">
              <AdminPanel />
            </PermissionGuard>
          )}

          {activeTab === "ai-testing" && (
            <PermissionGuard permission="canManageSystem">
              <AIAgentTesting />
            </PermissionGuard>
          )}

          {activeTab === "staff-management" && (
            <PermissionGuard permission="canManageCompany">
              <StaffManagement />
            </PermissionGuard>
          )}
          
          {activeTab === "account-settings" && (
            <div className="p-6">
              <AccountSettings user={user!} />
            </div>
          )}
        </div>
      </div>
      
      {/* ChatGPT Chat Bot */}
      <ChatBotToggle dateRange={currentDateRange} />
    </div>
  );
}
