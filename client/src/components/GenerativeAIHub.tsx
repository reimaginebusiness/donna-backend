import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Sparkles, 
  FileText, 
  Mail, 
  BarChart3, 
  Megaphone, 
  Target,
  Clock,
  CheckCircle,
  Copy,
  Download,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function GenerativeAIHub() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeGenerator, setActiveGenerator] = useState<string>("");
  const [generatedContent, setGeneratedContent] = useState<string>("");
  const [prompt, setPrompt] = useState("");

  const aiGenerators = [
    {
      id: "business_plan",
      title: "Business Plan Generator",
      description: "Create comprehensive business plans, strategies, and roadmaps",
      icon: FileText,
      color: "text-blue-600",
      prompts: [
        "Create a 90-day growth plan for my business",
        "Write a business expansion strategy",
        "Generate a competitive analysis framework",
        "Create a business model canvas"
      ]
    },
    {
      id: "marketing_content",
      title: "Marketing Content Creator",
      description: "Generate marketing copy, social media posts, and promotional content",
      icon: Megaphone,
      color: "text-purple-600",
      prompts: [
        "Write social media posts for product launch",
        "Create email marketing campaign content",
        "Generate website copy for services page",
        "Write promotional flyers text"
      ]
    },
    {
      id: "customer_communication",
      title: "Customer Communication",
      description: "Create professional emails, proposals, and customer communications",
      icon: Mail,
      color: "text-green-600",
      prompts: [
        "Write a follow-up email for potential customers",
        "Create a service proposal template",
        "Generate customer onboarding emails",
        "Write payment reminder messages"
      ]
    },
    {
      id: "reports_presentations",
      title: "Reports & Presentations",
      description: "Generate business reports, presentations, and documentation",
      icon: BarChart3,
      color: "text-orange-600",
      prompts: [
        "Create monthly business performance report",
        "Generate investor presentation outline",
        "Write quarterly review summary",
        "Create process documentation"
      ]
    },
    {
      id: "goal_planning",
      title: "Goal & Strategy Planning",
      description: "Set business goals, create action plans, and strategic initiatives",
      icon: Target,
      color: "text-red-600",
      prompts: [
        "Create SMART goals for next quarter",
        "Generate action plan for revenue growth",
        "Plan team development strategy",
        "Create customer retention plan"
      ]
    }
  ];

  const handleGenerate = async (generatorId: string, customPrompt?: string) => {
    const finalPrompt = customPrompt || prompt;
    if (!finalPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter what you'd like me to generate",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setActiveGenerator(generatorId);

    try {
      const response = await fetch("/api/ai/generate-content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: finalPrompt,
          type: generatorId,
          userContext: {
            companyName: user?.companyName,
            username: user?.username,
            role: user?.role
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate content");
      }

      const data = await response.json();
      setGeneratedContent(data.content);
      
      toast({
        title: "Content generated",
        description: "Your AI-generated content is ready!",
      });
    } catch (error) {
      console.error("Generation Error:", error);
      toast({
        title: "Generation failed",
        description: "Unable to generate content. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setActiveGenerator("");
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedContent);
      toast({
        title: "Copied!",
        description: "Content copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const downloadAsText = () => {
    const blob = new Blob([generatedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `generated-content-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Sparkles className="h-8 w-8 text-purple-600" />
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Generative AI Hub</h2>
            <p className="text-slate-600 text-lg">Let AI help you create business content, plans, and strategies</p>
          </div>
        </div>
        
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            Use AI to generate business content, marketing materials, customer communications, and strategic plans tailored for your business.
          </AlertDescription>
        </Alert>
      </div>

      <Tabs defaultValue="generators" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="generators">AI Generators</TabsTrigger>
          <TabsTrigger value="workspace">Content Workspace</TabsTrigger>
        </TabsList>

        <TabsContent value="generators" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {aiGenerators.map((generator) => {
              const Icon = generator.icon;
              return (
                <Card key={generator.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <Icon className={`h-6 w-6 ${generator.color}`} />
                      <div>
                        <CardTitle className="text-lg">{generator.title}</CardTitle>
                        <CardDescription className="text-sm">
                          {generator.description}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Quick prompts:</label>
                      <div className="space-y-1">
                        {generator.prompts.map((promptText, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            className="w-full text-left text-xs h-auto p-2 justify-start"
                            onClick={() => handleGenerate(generator.id, promptText)}
                            disabled={isGenerating}
                          >
                            {promptText}
                          </Button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="pt-2 border-t">
                      <Textarea
                        placeholder="Or describe what you want me to generate..."
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="text-sm"
                        rows={2}
                      />
                      <Button
                        className="w-full mt-2"
                        onClick={() => handleGenerate(generator.id)}
                        disabled={isGenerating}
                      >
                        {isGenerating && activeGenerator === generator.id ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Generate
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="workspace" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Generated Content Workspace
              </CardTitle>
              <CardDescription>
                Your AI-generated content will appear here. You can edit, copy, or download it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generatedContent ? (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={copyToClipboard}>
                      <Copy className="h-4 w-4 mr-1" />
                      Copy
                    </Button>
                    <Button variant="outline" size="sm" onClick={downloadAsText}>
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                    <Badge variant="secondary" className="ml-auto">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Generated {new Date().toLocaleTimeString()}
                    </Badge>
                  </div>
                  
                  <Textarea
                    value={generatedContent}
                    onChange={(e) => setGeneratedContent(e.target.value)}
                    className="min-h-[400px] font-mono text-sm"
                    placeholder="Your generated content will appear here..."
                  />
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No content generated yet</p>
                  <p className="text-sm">Use the AI Generators tab to create content</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}