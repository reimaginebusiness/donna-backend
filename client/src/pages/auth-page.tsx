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
import { Brain, TrendingUp, Shield, Users, BarChart3, DollarSign } from "lucide-react";
import logoPath from "@assets/logo_1753346454575.png";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    password: "",
    role: "business_user" as "business_user" | "admin" | "viewer"
  });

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
            <div className="flex items-center justify-center mb-4">
              <img 
                src={logoPath} 
                alt="The Donna Logo" 
                className="h-16 w-16 md:h-20 md:w-20 object-contain"
              />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Welcome to The Donna</h1>
            <p className="text-sm md:text-base text-gray-600 mt-2">Your AI-powered business management assistant</p>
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
                      <Input
                        id="login-password"
                        type="password"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        required
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Signing in..." : "Sign In"}
                    </Button>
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
                      <Input
                        id="register-password"
                        type="password"
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                        required
                      />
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
        <div className="max-w-lg text-center">
          <h2 className="text-4xl font-bold mb-6">AI-Powered Business Intelligence</h2>
          <p className="text-xl mb-8 text-blue-100">
            Transform your business with Donna's intelligent insights, automated tracking, and expert guidance.
          </p>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <TrendingUp className="h-8 w-8 mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Smart Analytics</h3>
              <p className="text-sm text-blue-100">AI-driven insights for better decisions</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <BarChart3 className="h-8 w-8 mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Real-time Tracking</h3>
              <p className="text-sm text-blue-100">Monitor cash flow and inventory live</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <DollarSign className="h-8 w-8 mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Profit Optimization</h3>
              <p className="text-sm text-blue-100">Maximize margins with AI guidance</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <Shield className="h-8 w-8 mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Secure & Reliable</h3>
              <p className="text-sm text-blue-100">Enterprise-grade security</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 justify-center">
            <Badge variant="secondary" className="bg-white/20 text-white">Multi-user Support</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white">Role-based Access</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white">AI Insights</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white">Real-time Data</Badge>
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