import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Eye, EyeOff, CheckCircle, AlertTriangle, Building2, UserCheck } from "lucide-react";

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [eligibilityStatus, setEligibilityStatus] = useState<{
    eligible: boolean;
    message: string;
    clientName?: string;
  } | null>(null);
  const [registrationComplete, setRegistrationComplete] = useState(false);

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      username: "",
      password: "",
      confirmPassword: ""
    }
  });

  // Check email eligibility
  const checkEligibilityMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("/api/check-registration-eligibility", {
        method: "POST",
        body: { email }
      });
      return await res.json();
    },
    onSuccess: (data) => {
      setEligibilityStatus(data);
      if (data.eligible) {
        toast({
          title: "Email verified!",
          description: `Welcome ${data.clientName}! You can now create your account.`,
        });
      } else {
        toast({
          title: "Email not eligible",
          description: data.message,
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error checking email",
        description: "Please try again or contact support.",
        variant: "destructive",
      });
    }
  });

  // Register user
  const registerMutation = useMutation({
    mutationFn: async (userData: RegisterForm) => {
      const res = await apiRequest("/api/register", {
        method: "POST",
        body: {
          email: userData.email,
          username: userData.username,
          password: userData.password
        }
      });
      return await res.json();
    },
    onSuccess: () => {
      setRegistrationComplete(true);
      toast({
        title: "Registration successful!",
        description: "Your account has been created. You can now log in.",
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: RegisterForm) => {
    if (!eligibilityStatus?.eligible) {
      toast({
        title: "Please verify your email first",
        description: "Check your email eligibility before registering.",
        variant: "destructive",
      });
      return;
    }
    registerMutation.mutate(data);
  };

  const checkEmailEligibility = () => {
    const email = form.getValues("email");
    if (!email) {
      toast({
        title: "Please enter your email",
        description: "Enter your email address to check eligibility.",
        variant: "destructive",
      });
      return;
    }
    checkEligibilityMutation.mutate(email);
  };

  if (registrationComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-400">
              Registration Complete!
            </CardTitle>
            <CardDescription>
              Your account has been successfully created. You can now log in to access The Donna.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => window.location.href = '/auth'} 
              className="w-full"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <CardTitle className="text-2xl font-bold">
            Join The Donna
          </CardTitle>
          <CardDescription>
            Create your account to access your business management dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* Email Field with Eligibility Check */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          placeholder="your@email.com"
                          disabled={eligibilityStatus?.eligible}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={checkEmailEligibility}
                        disabled={checkEligibilityMutation.isPending || eligibilityStatus?.eligible}
                      >
                        {checkEligibilityMutation.isPending ? "Checking..." : "Verify"}
                      </Button>
                    </div>
                    <FormMessage />
                    {eligibilityStatus && (
                      <div className={`flex items-center gap-2 text-sm ${
                        eligibilityStatus.eligible 
                          ? 'text-green-600 dark:text-green-400' 
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {eligibilityStatus.eligible ? (
                          <>
                            <UserCheck className="w-4 h-4" />
                            <span>✓ {eligibilityStatus.clientName} - Email verified!</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4" />
                            <span>{eligibilityStatus.message}</span>
                          </>
                        )}
                      </div>
                    )}
                  </FormItem>
                )}
              />

              {/* Username Field */}
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Choose a username"
                        disabled={!eligibilityStatus?.eligible}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Password Field */}
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a password"
                          disabled={!eligibilityStatus?.eligible}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Confirm Password Field */}
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          disabled={!eligibilityStatus?.eligible}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full"
                disabled={!eligibilityStatus?.eligible || registerMutation.isPending}
              >
                {registerMutation.isPending ? "Creating Account..." : "Create Account"}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{" "}
              <a href="/auth" className="text-blue-600 hover:underline dark:text-blue-400">
                Sign in here
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}