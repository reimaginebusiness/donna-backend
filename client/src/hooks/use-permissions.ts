import { useAuth } from './use-auth';
import { 
  hasPermission, 
  hasFeatureAccess, 
  canAccessFinancialData, 
  getBusinessRolePermissions, 
  getFeatureAccess,
  type UserRole,
  type BusinessRole,
  ROLE_PERMISSIONS 
} from '@shared/permissions';

export function usePermissions() {
  const { user } = useAuth();
  
  if (!user) {
    return {
      hasPermission: () => false,
      hasFeatureAccess: () => false,
      canAccessFinancialData: () => false,
      getFeatureAccess: () => 'none',
      businessRolePermissions: null,
      isOwner: false,
      isStaff: false,
      isAdmin: false,
      canManageUsers: false,
      canViewAllData: false,
      canExportData: false
    };
  }

  const userRole = user.role as UserRole;
  const businessRole = user.businessRole as BusinessRole;
  const businessRolePermissions = businessRole ? getBusinessRolePermissions(businessRole) : null;

  return {
    // Permission checking functions
    hasPermission: (permission: keyof typeof ROLE_PERMISSIONS.admin) => 
      hasPermission(userRole, permission),
    
    hasFeatureAccess: (feature: string) => 
      hasFeatureAccess(userRole, feature, user),
    
    canAccessFinancialData: (dataType: 'full' | 'limited' | 'own-only' = 'full') => 
      canAccessFinancialData(userRole, dataType),
    
    getFeatureAccess: (feature: any) => 
      getFeatureAccess(userRole, feature),

    // Business role permissions
    businessRolePermissions,

    // Quick role checks
    isOwner: userRole === 'owner' || businessRole === 'owner',
    isStaff: userRole === 'staff' || businessRole === 'staff', 
    isAdmin: userRole === 'admin',
    isViewer: userRole === 'viewer',

    // Common permission shortcuts
    canManageUsers: hasPermission(userRole, 'canManageUsers'),
    canViewAllData: hasPermission(userRole, 'canViewAllData'),
    canExportData: hasPermission(userRole, 'canExportData'),
    canManageSystem: hasPermission(userRole, 'canManageSystem'),
    canViewAnalytics: hasPermission(userRole, 'canViewAnalytics'),
    canManageAI: hasPermission(userRole, 'canManageAI'),

    // Current user info
    userRole,
    businessRole,
    user
  };
}

// Hook for checking specific feature access
export function useFeatureAccess(feature: string) {
  const { hasFeatureAccess, getFeatureAccess, userRole } = usePermissions();
  
  return {
    hasAccess: hasFeatureAccess(feature),
    accessLevel: getFeatureAccess(feature as any),
    isFullAccess: getFeatureAccess(feature as any) === 'full',
    isReadOnly: getFeatureAccess(feature as any) === 'read-only',
    isLimited: getFeatureAccess(feature as any) === 'limited',
    hasNoAccess: getFeatureAccess(feature as any) === 'none',
    userRole
  };
}

// Hook for business operations permissions
export function useBusinessPermissions() {
  const { businessRolePermissions, isOwner, isStaff, user } = usePermissions();
  
  return {
    // User management
    canAddStaff: businessRolePermissions?.canAddUsers || false,
    canRemoveStaff: businessRolePermissions?.canRemoveUsers || false,
    
    // Data access
    canViewReports: businessRolePermissions?.canViewReports || false,
    canExportBusinessData: businessRolePermissions?.canExportData || false,
    canViewFullFinancials: businessRolePermissions?.canViewFullFinancials || false,
    
    // Settings
    canManageBusinessSettings: businessRolePermissions?.canManageSettings || false,
    
    // Operations
    canEnterData: businessRolePermissions?.canEnterData || false,
    canViewOwnData: businessRolePermissions?.canViewOwnData || false,
    canUpdateInventory: businessRolePermissions?.canUpdateInventory || false,
    
    // Role info
    isOwner,
    isStaff,
    companyName: user?.companyName,
    businessRole: user?.businessRole
  };
}