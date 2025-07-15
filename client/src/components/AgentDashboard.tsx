import { Shield, Megaphone, TrendingUp, Settings, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function AgentDashboard() {
  const agents = [
    {
      name: "Cash Flow Guardian",
      description: "Monitoring liquidity",
      icon: Shield,
      priority: "High Priority",
      priorityColor: "bg-red-100 text-red-800",
      bgColor: "from-blue-50 to-blue-100",
      borderColor: "border-blue-200",
      iconColor: "bg-blue-500",
      message: "Warning: Account receivables overdue by $12,450. Recommend immediate follow-up on 3 clients.",
      actions: [
        { label: "View Details", variant: "default" as const, color: "bg-blue-500 hover:bg-blue-600" },
        { label: "Send Reminders", variant: "outline" as const, color: "border-blue-200 text-blue-600" },
      ],
    },
    {
      name: "Sales Coach",
      description: "Optimizing revenue",
      icon: Megaphone,
      priority: "Medium Priority",
      priorityColor: "bg-yellow-100 text-yellow-800",
      bgColor: "from-green-50 to-green-100",
      borderColor: "border-green-200",
      iconColor: "bg-green-500",
      message: "Opportunity: Product X shows 35% higher margins. Recommend promoting to existing customers.",
      actions: [
        { label: "Create Campaign", variant: "default" as const, color: "bg-green-500 hover:bg-green-600" },
        { label: "View Analytics", variant: "outline" as const, color: "border-green-200 text-green-600" },
      ],
    },
    {
      name: "Profit Maximizer",
      description: "Margin optimization",
      icon: TrendingUp,
      priority: "Low Priority",
      priorityColor: "bg-green-100 text-green-800",
      bgColor: "from-purple-50 to-purple-100",
      borderColor: "border-purple-200",
      iconColor: "bg-purple-500",
      message: "Insight: Adjusting pricing on Service Y could increase monthly profits by $2,340.",
      actions: [
        { label: "Review Pricing", variant: "default" as const, color: "bg-purple-500 hover:bg-purple-600" },
        { label: "Simulate Impact", variant: "outline" as const, color: "border-purple-200 text-purple-600" },
      ],
    },
    {
      name: "Efficiency Orchestrator",
      description: "Process optimization",
      icon: Settings,
      priority: "Info",
      priorityColor: "bg-blue-100 text-blue-800",
      bgColor: "from-orange-50 to-orange-100",
      borderColor: "border-orange-200",
      iconColor: "bg-orange-500",
      message: "Recommendation: Automate inventory reordering for 5 items to save 3 hours weekly.",
      actions: [
        { label: "Setup Automation", variant: "default" as const, color: "bg-orange-500 hover:bg-orange-600" },
        { label: "View Items", variant: "outline" as const, color: "border-orange-200 text-orange-600" },
      ],
    },
  ];

  const metrics = [
    { label: "Actions Taken", value: "127", color: "text-slate-900" },
    { label: "Savings Generated", value: "$45,670", color: "text-green-600" },
    { label: "Avg Response Time", value: "2.3m", color: "text-blue-600" },
    { label: "Efficiency Score", value: "94%", color: "text-purple-600" },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">AI Agent Dashboard</h2>
        <p className="text-slate-600">Your intelligent business advisors working 24/7</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {agents.map((agent, index) => (
          <div
            key={index}
            className={`bg-gradient-to-r ${agent.bgColor} rounded-lg p-6 border ${agent.borderColor}`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <div className={`w-12 h-12 ${agent.iconColor} rounded-full flex items-center justify-center`}>
                  <agent.icon className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="font-semibold text-slate-900">{agent.name}</h3>
                  <p className="text-sm text-slate-600">{agent.description}</p>
                </div>
              </div>
              <Badge className={`${agent.priorityColor} text-xs px-2 py-1`}>
                {agent.priority}
              </Badge>
            </div>
            <p className="text-sm text-slate-700 mb-4">{agent.message}</p>
            <div className="flex gap-2">
              {agent.actions.map((action, actionIndex) => (
                <Button
                  key={actionIndex}
                  variant={action.variant}
                  size="sm"
                  className={`${action.color} text-sm transition-colors`}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-slate-50 rounded-lg p-4 text-center">
            <div className={`text-2xl font-bold ${metric.color}`}>{metric.value}</div>
            <div className="text-sm text-slate-600">{metric.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
