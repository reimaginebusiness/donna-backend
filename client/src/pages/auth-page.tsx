import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Eye, EyeOff, Brain, TrendingUp, Shield, Users, BarChart3, DollarSign, Zap, Target, Bot, Package, Lightbulb } from "lucide-react";
import { FaGoogle, FaMicrosoft } from "react-icons/fa";
import logoPath from "@assets/image_1753347834395.png";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const { toast } = useToast();
  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    businessRole: "owner" as "owner" | "staff",
    companyName: "",
    role: "business_user" as "business_user" | "admin" | "viewer"
  });
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);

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
    
    // Validate password confirmation
    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match. Please try again.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate password strength
    if (registerData.password.length < 8) {
      toast({
        title: "Weak Password",
        description: "Password must be at least 8 characters long.",
        variant: "destructive"
      });
      return;
    }
    
    registerMutation.mutate(registerData);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReset(true);
    
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail })
      });
      
      if (response.ok) {
        toast({
          title: "Reset Email Sent",
          description: "If an account exists with this email, you'll receive password reset instructions.",
        });
        setForgotPasswordOpen(false);
        setForgotPasswordEmail("");
      } else {
        toast({
          title: "Reset Failed",
          description: "Unable to send reset email. Please try again later.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmittingReset(false);
    }
  };

  const handleOAuthLogin = (provider: 'google' | 'microsoft') => {
    // Redirect to OAuth provider
    window.location.href = `/api/auth/${provider}`;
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
            <p className="text-sm text-gray-600 mt-2">Helping small businesses thrive, one smart insight at a time.</p>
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
                      <Label htmlFor="login-username">Username or Email</Label>
                      <Input
                        id="login-username"
                        type="text"
                        value={loginData.username}
                        onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                        placeholder="Enter username or email"
                        required
                        autoComplete="username"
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
                          placeholder="Enter your password"
                          required
                          autoComplete="current-password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword(!showLoginPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                          aria-label={showLoginPassword ? "Hide password" : "Show password"}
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
                      <Dialog open={forgotPasswordOpen} onOpenChange={setForgotPasswordOpen}>
                        <DialogTrigger asChild>
                          <button
                            type="button"
                            className="text-sm text-blue-600 hover:text-blue-800 underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
                          >
                            Forgot your password?
                          </button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Reset Password</DialogTitle>
                            <DialogDescription>
                              Enter your email address and we'll send you instructions to reset your password.
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleForgotPassword} className="space-y-4">
                            <div>
                              <Label htmlFor="reset-email">Email Address</Label>
                              <Input
                                id="reset-email"
                                type="email"
                                value={forgotPasswordEmail}
                                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                                placeholder="Enter your email"
                                required
                                autoComplete="email"
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setForgotPasswordOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button type="submit" disabled={isSubmittingReset}>
                                {isSubmittingReset ? "Sending..." : "Send Reset Email"}
                              </Button>
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    
                    {/* Social Login Options */}
                    <div className="mt-6">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-white px-2 text-gray-500">Or continue with</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOAuthLogin('google')}
                          className="w-full"
                        >
                          <FaGoogle className="mr-2 h-4 w-4" />
                          Google
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOAuthLogin('microsoft')}
                          className="w-full"
                        >
                          <FaMicrosoft className="mr-2 h-4 w-4" />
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
                  <CardDescription>Join thousands of businesses using The Donna</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="register-username">Full Name *</Label>
                        <Input
                          id="register-username"
                          type="text"
                          value={registerData.username}
                          onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                          placeholder="Enter your full name"
                          required
                          autoComplete="name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="register-email">Business Email *</Label>
                        <Input
                          id="register-email"
                          type="email"
                          value={registerData.email}
                          onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                          placeholder="your@business.com"
                          required
                          autoComplete="email"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="register-company">Company Name *</Label>
                      <Input
                        id="register-company"
                        type="text"
                        value={registerData.companyName}
                        onChange={(e) => setRegisterData({ ...registerData, companyName: e.target.value })}
                        placeholder="Your Business Name"
                        required
                        autoComplete="organization"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="register-business-role">Your Role in Business *</Label>
                      <Select value={registerData.businessRole} onValueChange={(value) => setRegisterData({ ...registerData, businessRole: value as any })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="owner">Owner/Founder</SelectItem>
                          <SelectItem value="staff">Staff/Employee</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="register-password">Password *</Label>
                        <div className="relative">
                          <Input
                            id="register-password"
                            type={showRegisterPassword ? "text" : "password"}
                            value={registerData.password}
                            onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                            placeholder="Minimum 8 characters"
                            required
                            autoComplete="new-password"
                            className="pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                            aria-label={showRegisterPassword ? "Hide password" : "Show password"}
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
                        <Label htmlFor="confirm-password">Confirm Password *</Label>
                        <div className="relative">
                          <Input
                            id="confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            value={registerData.confirmPassword}
                            onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                            placeholder="Confirm your password"
                            required
                            autoComplete="new-password"
                            className="pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-xs text-gray-500">
                      By creating an account, you agree to our Terms of Service and Privacy Policy.
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Creating account..." : "Create Account"}
                    </Button>
                    
                    {/* Social Registration Options */}
                    <div className="mt-6">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-white px-2 text-gray-500">Or sign up with</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOAuthLogin('google')}
                          className="w-full"
                        >
                          <FaGoogle className="mr-2 h-4 w-4" />
                          Google
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOAuthLogin('microsoft')}
                          className="w-full"
                        >
                          <FaMicrosoft className="mr-2 h-4 w-4" />
                          Microsoft
                        </Button>
                      </div>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Hero section */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white p-6 items-center justify-center relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-purple-600/5 to-indigo-800/10"></div>
        
        <div className="max-w-xl w-full relative z-10">
          <div className="text-center mb-8">

            <h2 className="text-2xl xl:text-3xl font-bold mb-3 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
              Make Smarter Business Moves with The Donna
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Real-time insights, easy tracking, and a friendly AI to guide your day.
            </p>
          </div>
          
          {/* Features Grid */}
          <div className="grid gap-3 mb-8">
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-blue-400/30 transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-2 rounded-lg group-hover:scale-105 transition-transform duration-300">
                  <Zap className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white mb-0.5">Cash Pulse</h3>
                  <p className="text-slate-300 text-xs">Know your cash flow in real-time</p>
                </div>
              </div>
            </div>
            
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-green-400/30 transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-green-400 to-green-600 p-2 rounded-lg group-hover:scale-105 transition-transform duration-300">
                  <Package className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white mb-0.5">Smart Inventory</h3>
                  <p className="text-slate-300 text-xs">Track stock with intelligent alerts</p>
                </div>
              </div>
            </div>

            {/* Profit Lens */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-orange-400/30 transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-2 rounded-lg group-hover:scale-105 transition-transform duration-300">
                  <TrendingUp className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white mb-0.5">Profit Lens</h3>
                  <p className="text-slate-300 text-xs">Analyze profitability and margins</p>
                </div>
              </div>
            </div>

            {/* Business Drivers */}
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-yellow-400/30 transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 p-2 rounded-lg group-hover:scale-105 transition-transform duration-300">
                  <BarChart3 className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white mb-0.5">Business Drivers</h3>
                  <p className="text-slate-300 text-xs">Track key performance metrics</p>
                </div>
              </div>
            </div>
            
            <div className="group bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-purple-400/30 transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-purple-400 to-purple-600 p-2 rounded-lg group-hover:scale-105 transition-transform duration-300">
                  <Brain className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white mb-0.5">Finance Agent</h3>
                  <p className="text-slate-300 text-xs">Get personalized business guidance</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}