// Role-based permissions for client companies using The Donna

export type UserRole = 'admin' | 'owner' | 'staff' | 'viewer';
export type BusinessRole = 'owner' | 'staff';

// Define what each role can access
export const ROLE_PERMISSIONS = {
  // Admin (your role as SaaS provider)
  admin: {
    // Full system access
    canManageUsers: true,
    canManageCompany: false, // Admins don't manage individual company staff
    canViewAllData: true,
    canExportData: true,
    canManageSystem: true,
    canViewAnalytics: true,
    canManageAI: true,
    features: ['all'] // Access to everything including admin panel
  },
  
  // Owner (client business owner - Donald, Khraw, etc.)
  owner: {
    // Full business management access
    canManageUsers: true, // Can add/remove staff
    canManageCompany: true, // Can manage company staff and settings
    canViewAllData: true, // See all business data
    canExportData: true, // Export business data
    canManageSystem: false, // No system admin access
    canViewAnalytics: true, // Full business analytics
    canManageAI: true, // Configure AI settings
    features: [
      'daily-entries',
      'stock-tracker', 
      'cash-pulse',
      'profit-lens',
      'business-drivers',
      'agent-dashboard',
      'client-vault', // If they have clients
      'staff-management', // Can manage staff accounts
      'ai-insights',
      'executive-dashboard',
      'trends',
      'settings'
    ]
  },
  
  // Staff (client employees)
  staff: {
    // Limited operational access
    canManageUsers: false, // Cannot manage other users
    canManageCompany: false, // Cannot manage company settings
    canViewAllData: false, // Limited data access
    canExportData: false, // Cannot export data
    canManageSystem: false, // No system access
    canViewAnalytics: false, // Limited analytics
    canManageAI: false, // Cannot change AI settings
    features: [
      'daily-entries', // Can add transactions
      'stock-tracker', // Can update inventory
      'cash-pulse', // Can view cash flow (limited)
    ]
  },
  
  // Viewer (read-only access)
  viewer: {
    canManageUsers: false,
    canManageCompany: false, // Cannot manage company settings
    canViewAllData: false, // Very limited read access
    canExportData: false,
    canManageSystem: false,
    canViewAnalytics: false,
    canManageAI: false,
    features: [
      'cash-pulse', // Read-only view
      'stock-tracker' // Read-only inventory view
    ]
  }
} as const;

// Permission checking functions
export function hasPermission(userRole: UserRole, permission: keyof typeof ROLE_PERMISSIONS.admin): boolean {
  const rolePerms = ROLE_PERMISSIONS[userRole];
  return rolePerms[permission] || false;
}

export function hasFeatureAccess(userRole: UserRole, feature: string, user?: any): boolean {
  // Admin always has access to everything
  if (userRole === 'admin') return true;
  
  // Normalize feature name (convert between dashes and underscores)
  const normalizedFeature = feature.replace(/-/g, '_');
  const dashFeature = feature.replace(/_/g, '-');
  
  // For all users (including owners), check their individual feature access array
  if (user?.featureAccess) {
    return user.featureAccess.includes(normalizedFeature) || 
           user.featureAccess.includes(dashFeature) ||
           user.featureAccess.includes(feature);
  }
  
  // For other roles, use role-based permissions as fallback
  const rolePerms = ROLE_PERMISSIONS[userRole];
  return rolePerms.features.includes('all') || 
         rolePerms.features.includes(feature) ||
         rolePerms.features.includes(normalizedFeature) ||
         rolePerms.features.includes(dashFeature);
}

export function canAccessFinancialData(userRole: UserRole, dataType: 'full' | 'limited' | 'own-only'): boolean {
  switch (userRole) {
    case 'admin':
    case 'owner':
      return true; // Full access
    case 'staff':
      return dataType !== 'full'; // Limited access
    case 'viewer':
      return dataType === 'own-only'; // Very limited
    default:
      return false;
  }
}

// Business role specific permissions (within a client company)
export function getBusinessRolePermissions(businessRole: BusinessRole) {
  return {
    canAddUsers: businessRole === 'owner',
    canRemoveUsers: businessRole === 'owner',
    canViewReports: businessRole === 'owner',
    canExportData: businessRole === 'owner',
    canManageSettings: businessRole === 'owner',
    canViewFullFinancials: businessRole === 'owner',
    // Staff permissions
    canEnterData: true, // Both can enter daily data
    canViewOwnData: true, // Both can see their own entries
    canUpdateInventory: true, // Both can update inventory
  };
}

// Feature access matrix for easy checking
export const FEATURE_ACCESS_MATRIX = {
  'daily-entries': {
    admin: 'full',
    owner: 'full', 
    staff: 'limited', // Can add but limited view
    viewer: 'none'
  },
  'stock-tracker': {
    admin: 'full',
    owner: 'full',
    staff: 'limited', // Can update but limited reporting
    viewer: 'read-only'
  },
  'cash-pulse': {
    admin: 'full',
    owner: 'full',
    staff: 'read-only', // Can see current status only
    viewer: 'read-only'
  },
  'profit-lens': {
    admin: 'full',
    owner: 'full',
    staff: 'none',
    viewer: 'none'
  },
  'business-drivers': {
    admin: 'full',
    owner: 'full',
    staff: 'none',
    viewer: 'none'
  },
  'agent-dashboard': {
    admin: 'full',
    owner: 'full',
    staff: 'limited', // Basic insights only
    viewer: 'none'
  },
  'ai-insights': {
    admin: 'full',
    owner: 'full',
    staff: 'limited', // Basic AI help
    viewer: 'none'
  },
  'client-vault': {
    admin: 'full',
    owner: 'full', // If they manage clients
    staff: 'read-only', // If they interact with clients
    viewer: 'none'
  },
  'admin-panel': {
    admin: 'full',
    owner: 'none',
    staff: 'none',
    viewer: 'none'
  }
} as const;

export function getFeatureAccess(userRole: UserRole, feature: keyof typeof FEATURE_ACCESS_MATRIX): string {
  return FEATURE_ACCESS_MATRIX[feature][userRole] || 'none';
}