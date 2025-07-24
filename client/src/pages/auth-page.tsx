import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, Shield, Users, BarChart3, DollarSign, Eye, EyeOff, Zap, Target, Bot, Package, Lightbulb } from "lucide-react";
import logoPath from "@assets/image_1753347834395.png";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    password: "",
    role: "business_user" as "business_user" | "admin" | "viewer"
  });
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(loginData);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate(registerData);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Auth forms */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-6 md:mb-8">
            <div className="flex items-center justify-center mb-6">
              <img 
                src={logoPath} 
                alt="The Donna Logo" 
                className="h-24 w-auto md:h-32 md:w-auto object-contain"
              />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Welcome to The Donna</h1>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Sign In</CardTitle>
                  <CardDescription>Enter your credentials to access your account</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <Label htmlFor="login-username">Username</Label>
                      <Input
                        id="login-username"
                        type="text"
                        value={loginData.username}
                        onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="login-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="login-password"
                          type={showLoginPassword ? "text" : "password"}
                          value={loginData.password}
                          onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                          required
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword(!showLoginPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Signing in..." : "Sign In"}
                    </Button>
                    
                    {/* Forgot Password Link */}
                    <div className="text-center">
                      <button
                        type="button"
                        className="text-sm text-blue-600 hover:text-blue-800 underline"
                        onClick={() => {
                          // TODO: Implement forgot password functionality
                          alert("Forgot password functionality will be implemented soon. Please contact your administrator for password reset.");
                        }}
                      >
                        Forgot your password?
                      </button>
                    </div>

                    {/* Social Login Options */}
                    <div className="mt-4">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-white px-2 text-muted-foreground">Or continue with</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <Button
                          variant="outline"
                          type="button"
                          className="w-full"
                          onClick={() => {
                            // TODO: Implement Google OAuth
                            alert("Google Sign-In will be available soon!");
                          }}
                        >
                          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                            <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                          </svg>
                          Google
                        </Button>
                        <Button
                          variant="outline"
                          type="button"
                          className="w-full"
                          onClick={() => {
                            // TODO: Implement Microsoft OAuth
                            alert("Microsoft Sign-In will be available soon!");
                          }}
                        >
                          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zM24 11.4H12.6V0H24v11.4z"/>
                          </svg>
                          Microsoft
                        </Button>
                      </div>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>Join thousands of businesses using Donna</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <Label htmlFor="register-username">Username</Label>
                      <Input
                        id="register-username"
                        type="text"
                        value={registerData.username}
                        onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="register-email">Email</Label>
                      <Input
                        id="register-email"
                        type="email"
                        value={registerData.email}
                        onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="register-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="register-password"
                          type={showRegisterPassword ? "text" : "password"}
                          value={registerData.password}
                          onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                          required
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                        >
                          {showRegisterPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="register-role">Account Type</Label>
                      <Select 
                        value={registerData.role} 
                        onValueChange={(value) => setRegisterData({ ...registerData, role: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select account type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="business_user">Business Owner</SelectItem>
                          <SelectItem value="viewer">Team Member</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Creating account..." : "Create Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Hero section - Hidden on mobile, visible on large screens */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white p-12 items-center justify-center overflow-y-auto relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-purple-600/5 to-indigo-800/10"></div>
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(59, 130, 246, 0.1) 0%, transparent 50%), 
                           radial-gradient(circle at 75% 75%, rgba(147, 51, 234, 0.1) 0%, transparent 50%)`
        }}></div>
        
        <div className="max-w-2xl w-full relative z-10">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-400/20 rounded-full px-4 py-2 mb-6">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-blue-200">Trusted by 10,000+ businesses worldwide</span>
            </div>
            <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
              Transform Your Business Intelligence
            </h2>
            <p className="text-xl text-slate-300 leading-relaxed max-w-xl mx-auto">
              Join thousands of businesses making smarter decisions with AI-powered insights and real-time analytics.
            </p>
          </div>
          
          {/* Features Grid */}
          <div className="grid gap-4 mb-12">
            {/* Cash Pulse */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:bg-white/10 hover:border-blue-400/30 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Zap className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white mb-1">Cash Pulse</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Real-time cash flow forecasting with intelligent insights
                  </p>
                </div>
                <div className="text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Profit Lens */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:bg-white/10 hover:border-green-400/30 transition-all duration-500 hover:shadow-2xl hover:shadow-green-500/10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-green-400 to-green-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Target className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white mb-1">Profit Lens</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Pinpoint exactly where your business makes money
                  </p>
                </div>
                <div className="text-green-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Finance Agent */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:bg-white/10 hover:border-purple-400/30 transition-all duration-500 hover:shadow-2xl hover:shadow-purple-500/10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-purple-400 to-purple-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white mb-1">AI Finance Agent</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    24/7 intelligent financial advisor powered by AI
                  </p>
                </div>
                <div className="text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Brain className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Stock Tracker */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:bg-white/10 hover:border-orange-400/30 transition-all duration-500 hover:shadow-2xl hover:shadow-orange-500/10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Package className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white mb-1">Smart Inventory</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Real-time stock tracking with predictive analytics
                  </p>
                </div>
                <div className="text-orange-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <BarChart3 className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Business Drivers */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:bg-white/10 hover:border-yellow-400/30 transition-all duration-500 hover:shadow-2xl hover:shadow-yellow-500/10">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Lightbulb className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white mb-1">Growth Analytics</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Identify key drivers that impact your bottom line
                  </p>
                </div>
                <div className="text-yellow-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Social Proof & CTA */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-8 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">99.9%</div>
                <div className="text-xs text-slate-400">Uptime</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-white">10K+</div>
                <div className="text-xs text-slate-400">Active Users</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-white">24/7</div>
                <div className="text-xs text-slate-400">Support</div>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2 justify-center">
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-200 border-blue-400/30 px-3 py-1 backdrop-blur-sm">
                Enterprise Security
              </Badge>
              <Badge variant="secondary" className="bg-green-500/20 text-green-200 border-green-400/30 px-3 py-1 backdrop-blur-sm">
                Real-time Analytics
              </Badge>
              <Badge variant="secondary" className="bg-purple-500/20 text-purple-200 border-purple-400/30 px-3 py-1 backdrop-blur-sm">
                AI-Powered
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile footer with key features - Only visible on mobile */}
      <div className="lg:hidden bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="text-center">
          <p className="text-sm font-medium mb-3">Trusted by businesses worldwide</p>
          <div className="flex flex-wrap gap-2 justify-center">
            <Badge variant="secondary" className="bg-white/20 text-white text-xs">AI Insights</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white text-xs">Real-time Data</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white text-xs">Multi-user Support</Badge>
          </div>
        </div>
      </div>
    </div>
  );
}