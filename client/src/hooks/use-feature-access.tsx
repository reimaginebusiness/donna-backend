import { useAuth } from "./use-auth";
import { FeatureName, AVAILABLE_FEATURES } from "@shared/schema";

export function useFeatureAccess() {
  const { user } = useAuth();

  const hasFeatureAccess = (feature: FeatureName): boolean => {
    if (!user) return false;
    
    // Admin always has access to everything
    if (user.role === "admin") {
      return true;
    }
    
    // Check user's specific feature access
    const userFeatures = user.featureAccess || [];
    return userFeatures.includes(feature);
  };

  const getAccessibleFeatures = (): FeatureName[] => {
    if (!user) return [];
    
    // Admin gets all features
    if (user.role === "admin") {
      return [...AVAILABLE_FEATURES];
    }
    
    // Return user's allowed features
    return (user.featureAccess || []) as FeatureName[];
  };

  return {
    hasFeatureAccess,
    getAccessibleFeatures,
    userFeatures: user?.featureAccess || [],
    isAdmin: user?.role === "admin"
  };
}