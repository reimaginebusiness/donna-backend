# Test Accounts for Role-Based Access Control

## Available Test Users

You can log in with any of these accounts to test the different permission levels:

### 1. **System Admin** (You as SaaS Provider)
- **Username**: `kharpurialfred@gmail.com`
- **Password**: `admin123`
- **Role**: Admin
- **Access**: Full system access, can manage all users and companies

### 2. **Business Owner** (Your Client - Full Access)
- **Username**: `business_owner`
- **Password**: `owner123`
- **Role**: Owner
- **Access**: Full business management features
  - ✅ Daily Entries (full access)
  - ✅ Stock Tracker (full access)
  - ✅ Cash Pulse (full access)
  - ✅ Profit Lens (owner only)
  - ✅ Business Drivers (owner only)
  - ✅ Finance Agent (full access)
  - ✅ AI Dashboards (full access)
  - ✅ Can export data
  - ✅ Can manage staff users

### 3. **Staff Member** (Employee - Limited Access)
- **Username**: `staff_user`
- **Password**: `staff123`
- **Role**: Staff
- **Access**: Limited operational features
  - ✅ Daily Entries (can add, limited viewing)
  - ✅ Stock Tracker (can update, limited reporting)
  - ✅ Cash Pulse (read-only view)
  - ❌ Profit Lens (no access)
  - ❌ Business Drivers (no access)
  - ✅ Finance Agent (basic AI help)
  - ❌ AI Dashboards (no access)
  - ❌ Cannot export data
  - ❌ Cannot manage other users

### 4. **Viewer** (Read-Only Access)
- **Username**: `viewer_user`
- **Password**: `viewer123`
- **Role**: Viewer
- **Access**: Very limited read-only access
  - ✅ Cash Pulse (read-only)
  - ✅ Stock Tracker (read-only)
  - ❌ All other features restricted

## How to Test

1. **Go to the login page**: Navigate to your app's login page
2. **Try different accounts**: Log in with each account above to see different permission levels
3. **Notice the differences**:
   - Different navigation tabs based on role
   - Visual role indicators (Crown for Owner, User icon for Staff, Shield for Admin)
   - Permission notices for limited/read-only access
   - Different available actions within each feature

## Expected Behavior

### Admin View
- Sees all tabs including "Admin Panel" and "AI Testing"
- Has orange borders around admin-specific tabs
- Shows "System Admin" badge with shield icon

### Owner View  
- Sees business management tabs (excludes admin-only features)
- Shows "Business Owner" badge with crown icon
- Full access to business features and data export

### Staff View
- Limited tabs (no Profit Lens or Business Drivers)
- Shows "Staff Member" badge with user icon
- Read-only notices on certain features
- Cannot access sensitive financial data

### Multi-Tenant Architecture
- Each client company (like "Test Company Inc") has its own Owner/Staff hierarchy
- You (as admin) maintain system-level access across all client companies
- Ready to scale from 10 → 100 → 1000 users

## Testing the Permission System

Try these scenarios:
1. **Login as staff_user** → Notice limited navigation and read-only notices
2. **Login as business_owner** → See full business features and crown icon
3. **Login as admin** → Access admin panel and system management features
4. **Switch between accounts** → Observe different UI adaptations and permissions

The role-based access control is now fully operational for your SaaS business model!