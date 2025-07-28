import { ReactNode } from 'react';
import { usePermissions, useFeatureAccess, useBusinessPermissions } from '@/hooks/use-permissions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, AlertTriangle, Crown, Users } from 'lucide-react';

interface PermissionGuardProps {
  children: ReactNode;
  feature?: string;
  permission?: string;
  businessPermission?: string;
  fallback?: ReactNode;
  requireOwner?: boolean;
  allowStaff?: boolean;
  showUpgrade?: boolean;
}

export function PermissionGuard({ 
  children, 
  feature, 
  permission, 
  businessPermission,
  fallback,
  requireOwner = false,
  allowStaff = false,
  showUpgrade = true
}: PermissionGuardProps) {
  const { hasPermission, isOwner, isStaff, isAdmin, user } = usePermissions();
  const featureAccess = feature ? useFeatureAccess(feature) : null;
  const businessPerms = useBusinessPermissions();

  // Check admin access (you as SaaS provider always have access)
  if (isAdmin) {
    return <>{children}</>;
  }

  // Check owner requirement
  if (requireOwner && !isOwner) {
    return fallback || (
      <PermissionDenied 
        title="Owner Access Required"
        message="This feature is only available to business owners."
        icon={<Crown className="h-5 w-5" />}
        showUpgrade={showUpgrade}
        upgradeMessage="Ask your business owner to grant you access or upgrade your role."
      />
    );
  }

  // Check staff access when allowed
  if (allowStaff && (isOwner || isStaff)) {
    return <>{children}</>;
  }

  // Check feature access
  if (feature && featureAccess) {
    if (featureAccess.hasNoAccess) {
      return fallback || (
        <PermissionDenied 
          title="Feature Not Available"
          message={`The ${feature.replace('-', ' ')} feature is not available for your role.`}
          showUpgrade={showUpgrade}
        />
      );
    }
  }

  // Check general permission
  if (permission && !hasPermission(permission as any)) {
    return fallback || (
      <PermissionDenied 
        title="Access Denied"
        message="You don't have permission to access this feature."
        showUpgrade={showUpgrade}
      />
    );
  }

  // Check business-specific permission
  if (businessPermission) {
    const hasBusinessPerm = (businessPerms as any)[businessPermission];
    if (!hasBusinessPerm) {
      return fallback || (
        <PermissionDenied 
          title="Business Permission Required"
          message="You need additional permissions within your company to access this feature."
          icon={<Users className="h-5 w-5" />}
          showUpgrade={showUpgrade}
          upgradeMessage="Contact your business owner to request access to this feature."
        />
      );
    }
  }

  // All checks passed, render children
  return <>{children}</>;
}

interface PermissionDeniedProps {
  title: string;
  message: string;
  icon?: ReactNode;
  showUpgrade?: boolean;
  upgradeMessage?: string;
}

function PermissionDenied({ 
  title, 
  message, 
  icon = <Lock className="h-5 w-5" />, 
  showUpgrade = true,
  upgradeMessage 
}: PermissionDeniedProps) {
  const { user, isStaff } = usePermissions();

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-gray-100 rounded-full w-fit">
            {icon}
          </div>
          <CardTitle className="flex items-center justify-center gap-2">
            {title}
          </CardTitle>
          <CardDescription className="text-base">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {/* Role Information */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">Your Current Access Level:</p>
            <div className="flex items-center justify-center gap-2">
              <span className="capitalize font-medium">
                {user?.businessRole || user?.role}
              </span>
              {user?.companyName && (
                <span className="text-gray-500">• {user.companyName}</span>
              )}
            </div>
          </div>

          {/* Upgrade Suggestion */}
          {showUpgrade && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Need More Access?</AlertTitle>
              <AlertDescription>
                {upgradeMessage || (
                  isStaff 
                    ? "Contact your business owner to request additional permissions."
                    : "This feature may be available with a different access level."
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 justify-center">
            <Button 
              variant="outline" 
              onClick={() => window.history.back()}
            >
              Go Back
            </Button>
            {isStaff && (
              <Button>
                Contact Owner
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Component for showing read-only access notice
export function ReadOnlyNotice({ feature }: { feature: string }) {
  return (
    <Alert className="mb-4">
      <Lock className="h-4 w-4" />
      <AlertTitle>Read-Only Access</AlertTitle>
      <AlertDescription>
        You have read-only access to {feature.replace('-', ' ')}. Contact your business owner to request editing permissions.
      </AlertDescription>
    </Alert>
  );
}

// Component for limited access notice
export function LimitedAccessNotice({ feature, limitations }: { feature: string; limitations: string }) {
  return (
    <Alert className="mb-4">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Limited Access</AlertTitle>
      <AlertDescription>
        Your access to {feature.replace('-', ' ')} is limited. {limitations}
      </AlertDescription>
    </Alert>
  );
}