import { useFeatureAccess } from "@/hooks/use-feature-access";
import { FeatureName } from "@shared/schema";
import PermissionDenied from "./PermissionDenied";

interface FeatureProtectedRouteProps {
  feature: FeatureName;
  children: React.ReactNode;
}

export default function FeatureProtectedRoute({ feature, children }: FeatureProtectedRouteProps) {
  const { hasFeatureAccess } = useFeatureAccess();

  if (!hasFeatureAccess(feature)) {
    return <PermissionDenied />;
  }

  return <>{children}</>;
}