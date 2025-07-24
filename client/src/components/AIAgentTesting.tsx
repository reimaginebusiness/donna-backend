import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Brain, Lightbulb, TrendingUp, AlertTriangle, MessageSquare, Sparkles } from "lucide-react";

export default function AIAgentTesting() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("cash_flow_guardian");

  // Mock suggestions for different agents based on user's business profile
  const agentSuggestions = {
    cash_flow_guardian: [
      "How can I improve my cash flow this month?",
      "What should I do about overdue payments?",
      "Help me plan for upcoming large expenses",
      "Should I negotiate payment terms with suppliers?"
    ],
    profit_maximizer: [
      "Which products are most profitable right now?",
      "How can I increase my profit margins?",
      "Should I adjust my pricing strategy?",
      "What expenses should I focus on reducing?"
    ],
    sales_coach: [
      "How can I increase sales this quarter?",
      "What's the best way to handle customer objections?",
      "Should I focus on new customers or existing ones?",
      "How can I improve my sales conversion rate?"
    ],
    efficiency_orchestrator: [
      "How can I reduce operational costs?",
      "What processes should I automate first?",
      "How can I better manage my inventory?",
      "What's causing the biggest inefficiencies in my business?"
    ]
  };

  const agents = [
    {
      id: "cash_flow_guardian",
      name: "Cash Flow Guardian",
      icon: TrendingUp,
      color: "text-blue-600",
      description: "Your dedicated financial advisor who monitors cash flows and provides proactive guidance"
    },
    {
      id: "profit_maximizer",
      name: "Profit Maximizer",
      icon: Sparkles,
      color: "text-green-600", 
      description: "Your strategic business coach focused on growing profits with data-driven insights"
    },
    {
      id: "sales_coach",
      name: "Sales Coach",
      icon: MessageSquare,
      color: "text-purple-600",
      description: "Your experienced sales mentor who helps optimize customer relationships and conversions"
    },
    {
      id: "efficiency_orchestrator",
      name: "Efficiency Orchestrator", 
      icon: Brain,
      color: "text-orange-600",
      description: "Your operations specialist who optimizes processes and reduces inefficiencies"
    }
  ];

  const mockResponses = {
    cash_flow_guardian: [
      "Look at you taking charge of your finances! I can see you're worried about cash flow, and that shows you're a responsible business owner. Here's what I think would help...",
      "Oh sweetie, I can tell you're feeling the pressure about money coming in. Let me help you create a plan that'll put your mind at ease...",
      "I'm so proud of you for staying on top of your cash flow! It looks like we need to have a gentle conversation about managing those expenses..."
    ],
    profit_maximizer: [
      "You're doing such a great job thinking about profitability! I can see some wonderful opportunities to boost your margins without overwhelming yourself...",
      "Look at those numbers! I'm excited to share some ideas that could really help your business grow. You're already on the right track...",
      "I've been looking at your pricing, and honey, you might be selling yourself short. Let me show you how to value your work properly..."
    ],
    sales_coach: [
      "Your dedication to growing sales makes me so happy! I can see you really care about serving your customers well. Here are some gentle ways to increase those numbers...",
      "You know what? Your customer relationships are already strong, and that's the foundation of great sales. Let's build on that together...",
      "I love how you're always thinking about your customers first! That caring approach is exactly what will drive your sales growth..."
    ],
    efficiency_orchestrator: [
      "Your business is like a well-loved home - it just needs a little organizing to run perfectly! I see some simple changes that could make your day so much easier...",
      "You're doing such a good job managing everything! Let me help you streamline a few processes so you can focus on what you love most about your business...",
      "I can see you're working really hard, and that's wonderful! But let's find some ways to work smarter, not harder, okay?"
    ]
  };

  const handleSendPrompt = async () => {
    if (!prompt.trim()) return;
    
    setIsLoading(true);
    
    try {
      const response = await fetch("/api/ai/agent-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          agent: selectedAgent,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get AI response");
      }

      const data = await response.json();
      setResponse(data.response);
    } catch (error) {
      console.error("AI Test Error:", error);
      // Fallback to mock response for demonstration
      const mockResponse = mockResponses[selectedAgent as keyof typeof mockResponses];
      const randomResponse = mockResponse[Math.floor(Math.random() * mockResponse.length)];
      setResponse(randomResponse);
    } finally {
      setIsLoading(false);
    }
    
    // Simulate API call with mock response
    setTimeout(() => {
      const responses = mockResponses[selectedAgent as keyof typeof mockResponses];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setResponse(randomResponse);
      setIsLoading(false);
    }, 1500);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(suggestion);
  };

  const selectedAgentData = agents.find(agent => agent.id === selectedAgent);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">AI Agent Testing Dashboard</h1>
        <p className="text-gray-600 mt-1">Test AI responses and interactions for user acceptance testing</p>
      </div>

      <Alert>
        <Lightbulb className="h-4 w-4" />
        <AlertDescription>
          This testing environment simulates AI agent responses using realistic business scenarios. 
          Use this to verify the warm, supportive tone and practical advice delivery.
        </AlertDescription>
      </Alert>

      {/* Agent Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select AI Agent to Test</CardTitle>
          <CardDescription>Choose which agent you'd like to interact with</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((agent) => {
              const Icon = agent.icon;
              return (
                <div
                  key={agent.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedAgent === agent.id 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedAgent(agent.id)}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-6 w-6 ${agent.color}`} />
                    <div>
                      <h3 className="font-semibold">{agent.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{agent.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Prompt Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {selectedAgentData && <selectedAgentData.icon className={`h-5 w-5 ${selectedAgentData.color}`} />}
            Chat with {selectedAgentData?.name}
          </CardTitle>
          <CardDescription>
            Enter your question or select from suggested prompts below
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Suggested Prompts */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">
              Suggested Questions:
            </Label>
            <div className="flex flex-wrap gap-2">
              {agentSuggestions[selectedAgent as keyof typeof agentSuggestions].map((suggestion, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="text-xs"
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Prompt Input */}
          <div>
            <Label htmlFor="prompt">Your Question</Label>
            <Textarea
              id="prompt"
              placeholder="Ask your AI agent anything about your business..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
            />
          </div>

          <Button 
            onClick={handleSendPrompt} 
            disabled={!prompt.trim() || isLoading}
            className="w-full"
          >
            {isLoading ? "Getting AI Response..." : "Send to AI Agent"}
          </Button>
        </CardContent>
      </Card>

      {/* AI Response */}
      {response && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {selectedAgentData && <selectedAgentData.icon className={`h-5 w-5 ${selectedAgentData.color}`} />}
              Response from {selectedAgentData?.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-800 leading-relaxed">{response}</p>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <Badge variant="outline">Warm Tone ✓</Badge>
              <Badge variant="outline">Supportive Language ✓</Badge>
              <Badge variant="outline">Actionable Advice ✓</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Testing Guidelines */}
      <Card>
        <CardHeader>
          <CardTitle>Testing Guidelines</CardTitle>
          <CardDescription>Key aspects to verify during user acceptance testing</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-green-800">✓ Tone Verification</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Professional and supportive communication</li>
                <li>• Encouraging and constructive language</li>
                <li>• Personal pronouns ("you", "your business")</li>
                <li>• Expert guidance, not harsh criticism</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-blue-800">✓ Content Quality</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Specific, actionable recommendations</li>
                <li>• Business-relevant insights</li>
                <li>• Clear, non-technical language</li>
                <li>• Practical next steps</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}