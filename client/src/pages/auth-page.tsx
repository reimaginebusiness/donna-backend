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
import { Brain, TrendingUp, Shield, Users, BarChart3, DollarSign, Eye, EyeOff } from "lucide-react";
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
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-blue-600 via-purple-600 to-blue-800 text-white p-8 items-center justify-center">
        <div className="max-w-2xl">
          <p className="text-xl mb-8 text-blue-100 text-center">
            Transform your business with Donna's intelligent insights, automated tracking, and expert guidance.
          </p>
          
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur p-5 rounded-lg">
              <h3 className="font-bold text-lg mb-2">Cash Pulse</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Ever wish your bank account came with a live financial forecast? Cash Pulse gives you clear, real-time visibility into every penny's journey, so you're always ahead of your cash flow.
              </p>
            </div>
            
            <div className="bg-white/10 backdrop-blur p-5 rounded-lg">
              <h3 className="font-bold text-lg mb-2">Profit Lens</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Tired of guessing where your business truly makes (or loses) its money? Profit Lens shines a light on your earnings, easily showing you which products or services are boosting your bottom line.
              </p>
            </div>
            
            <div className="bg-white/10 backdrop-blur p-5 rounded-lg">
              <h3 className="font-bold text-lg mb-2">Finance Agent</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Imagine having a super-smart financial advisor on call, 24/7, just for your business. Your Finance Agent is always ready to dive into your data, offering smart insights and actionable ideas to guide your every business decision.
              </p>
            </div>
            
            <div className="bg-white/10 backdrop-blur p-5 rounded-lg">
              <h3 className="font-bold text-lg mb-2">Stock Tracker</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Is your inventory a constant game of "what's left" and "what's selling"? Stock Tracker gives you real-time eyes on every item, ensuring you always know what you have and what you need to order.
              </p>
            </div>
            
            <div className="bg-white/10 backdrop-blur p-5 rounded-lg">
              <h3 className="font-bold text-lg mb-2">Business Drivers</h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Wonder what are the things to look at that truly impact your business? Business Drivers guides you to your business's true strengths and weaknesses by showing which key actions directly impact your profit and growth.
              </p>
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