# Complete CRM & Staff Management Testing Workflow

## Step 1: Create Test Leads
Login as Admin (kharpurialfred@gmail.com / admin123) and go to Admin Panel:

### Lead 1 - Restaurant Business
- **Business Name**: "Mama's Kitchen"
- **Contact Person**: "Sarah Johnson" 
- **Phone**: "+1-555-0123"
- **Email**: "sarah@mamaskitchen.com"
- **Source**: "Website"
- **Status**: "New"
- **Notes**: "Small family restaurant, wants better inventory tracking"

### Lead 2 - Retail Store
- **Business Name**: "Tech Gadgets Plus"
- **Contact Person**: "Mike Chen"
- **Phone**: "+1-555-0456" 
- **Email**: "mike@techgadgets.com"
- **Source**: "Referral"
- **Status**: "Contacted"
- **Notes**: "Electronics retail store, needs cash flow management"

## Step 2: Convert Lead to Client
Convert "Mama's Kitchen" lead to client:

### Conversion Details
- **Converted Date**: Today's date
- **Email**: sarah@mamaskitchen.com (can edit if needed)
- **Select Features**: Choose 4-5 features like:
  - ✅ Daily Entries
  - ✅ Stock Tracker  
  - ✅ Cash Pulse
  - ✅ Profit Lens
  - ✅ Business Drivers

### Expected Result
- Lead disappears from Acquisition Log
- New client appears in Client Vault with "Not started" training status
- Client has assigned features

## Step 3: Create Client User Account
### Registration Process
1. Go to: `http://localhost:5000/register`
2. Fill registration form:
   - **Email**: accounts4@chillibreeze.com (from converted Ceefle client)
   - **Username**: ceefle_user (or any preferred username)
   - **Password**: ceefle123
   - **Confirm Password**: ceefle123
3. Submit registration

### Expected Result ✅ COMPLETED
- **Account created successfully**: ceefle_user account created for Ceefle business
- **User Details**: 
  - Username: ceefle_user
  - Email: accounts4@chillibreeze.com
  - Company: Ceefle
  - Role: Owner
- **Features Assigned**: Daily Entries, Stock Tracker, Cash Pulse, Profit Lens, Business Drivers, Agent Dashboard
- **Registration Working**: Complete end-to-end registration system operational

## Step 4: Create Staff Account (from Business Owner)
Login as business_owner/owner123:

### Staff Creation
1. Go to Staff Management tab (visible only to business owners)
2. Click "Add Staff Member"
3. Fill staff details:
   - **Username**: staff_sarah
   - **Email**: staff@company.com
   - **Password**: staff123
   - **Select Features**: Choose 2-3 features like:
     - ✅ Daily Entries
     - ✅ Cash Pulse
     - ✅ Stock Tracker

### Expected Result  
- New staff account created
- Staff appears in Staff Management list
- Features properly assigned

## Step 5: Test Staff Account Access
Login as staff_sarah/staff123:

### Verification Points
- ✅ Can access only assigned features
- ✅ Navigation shows only granted tabs
- ✅ Cannot access Staff Management (owner-only)
- ✅ Cannot access Admin Panel
- ✅ Can perform operations in granted features

## Step 6: Test Client Account Access  
Login as sarah_mama/mama123:

### Verification Points
- ✅ Can access assigned features from conversion
- ✅ Cannot access features not assigned
- ✅ Can create cash entries, view reports, etc.
- ✅ Role-based permissions working

## Step 7: Update Client Training Status
As Admin, update client status:
1. Go to Client Vault
2. Find "Mama's Kitchen" client
3. Change status dropdown from "Not started" → "Under training" → "Completed"
4. When set to "Completed", should auto-progress to "Active"

## Step 8: Manage Staff Permissions
As business_owner:
1. Go to Staff Management
2. Click on staff_sarah's "Features" button
3. Add/remove features dynamically
4. Verify staff navigation updates in real-time

## Expected Final State
- **1 Active Client**: Mama's Kitchen (sarah_mama account)
- **1 Staff Member**: staff_sarah with limited feature access
- **1 Remaining Lead**: Tech Gadgets Plus (for future testing)
- **Complete Permission System**: Working role-based access control
- **Registration System**: Working client onboarding flow

## Test Accounts Summary
| Account Type | Username | Password | Features |
|-------------|----------|----------|----------|
| Admin | kharpurialfred@gmail.com | admin123 | All features |
| Business Owner | business_owner | owner123 | All features |
| Client | sarah_mama | mama123 | Assigned during conversion |
| Staff | staff_sarah | staff123 | Assigned by owner |

This workflow tests the complete SaaS multi-tenant architecture from lead generation to active user management.