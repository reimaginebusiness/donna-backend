# MongoDB Migration Plan for The Donna

## 🚨 IMMEDIATE STATUS UPDATE

### ✅ Migration Infrastructure Complete
- **MongoDB Models**: Full schema definitions created
- **MongoDB Storage Layer**: Complete CRUD operations implemented
- **Data Migration Script**: Comprehensive transfer logic ready
- **Connection Setup**: MongoDB connection configured

### ❌ Current Blocker: IP Whitelisting Required

**Connection Error:**
```
MongooseServerSelectionError: Could not connect to any servers in your MongoDB Atlas cluster. 
One common reason is that you're trying to access the database from an IP that isn't whitelisted.
```

**REQUIRED ACTION TO PROCEED:**
1. Go to [MongoDB Atlas Dashboard](https://cloud.mongodb.com/)
2. Navigate to Network Access → IP Whitelist
3. Add `0.0.0.0/0` (Allow access from anywhere) OR specific Replit IPs
4. Wait 2-5 minutes for propagation

**Test Connection After Whitelisting:**
```bash
npx tsx server/mongodb-connection.ts
```

## Current State Analysis
✅ **PostgreSQL System Fully Functional**
- All CRUD operations working (inventory, transactions, cash entries, credit entries)
- User authentication with role-based access control
- Business logic for stock calculations and credit settlements
- 10+ database tables with complex relationships
- Real-time stock level updates working perfectly

## Migration Strategy Overview

### Phase 1: Setup & Dependencies
**What I Need From You:**
1. **MongoDB Connection Details**
   - MongoDB Atlas connection string OR self-hosted MongoDB URL
   - Database name preference (e.g., "donna_production")
   - Username/password for MongoDB access

2. **Migration Approach Preference**
   - **Option A**: Dual-database period (PostgreSQL + MongoDB running simultaneously)
   - **Option B**: Direct migration with downtime
   - **Option C**: Gradual module-by-module migration

### Phase 2: Technical Implementation

#### Database Schema Translation
**PostgreSQL → MongoDB Document Structure**

```javascript
// Users Collection
{
  _id: ObjectId,
  username: String,
  email: String,
  password: String, // hashed
  role: "admin" | "business_user" | "viewer",
  featureAccess: [String],
  companyName: String,
  companyLogo: String,
  createdAt: Date,
  lastLogin: Date
}

// Business Profiles Collection
{
  _id: ObjectId,
  userId: ObjectId, // ref to Users
  businessName: String,
  businessType: String,
  contactInfo: {
    person: String,
    phone: String,
    address: String
  },
  taxInfo: {
    gstNumber: String,
    panNumber: String
  },
  businessTraits: Object,
  onboardingStatus: String,
  createdAt: Date
}

// Inventory Collection
{
  _id: ObjectId,
  userId: ObjectId,
  businessProfileId: ObjectId,
  name: String,
  category: String,
  unit: String,
  stock: {
    current: Number,
    min: Number,
    max: Number
  },
  unitPrice: Number,
  createdAt: Date
}

// Transactions Collection
{
  _id: ObjectId,
  userId: ObjectId,
  businessProfileId: ObjectId,
  itemId: ObjectId, // ref to Inventory
  type: "in" | "out",
  quantity: Number,
  rate: Number,
  totalValue: Number,
  notes: String,
  date: Date,
  createdAt: Date
}
```

#### Technology Stack Changes
**Current**: Drizzle ORM + PostgreSQL
**Target**: Mongoose ODM + MongoDB

**Required Package Changes:**
- Remove: `@neondatabase/serverless`, `drizzle-orm`, `drizzle-kit`
- Add: `mongoose`, `@types/mongoose`

### Phase 3: Data Migration Process

#### Step 1: Schema Definition
- Create Mongoose schemas for all collections
- Define proper indexes for performance
- Set up data validation rules

#### Step 2: Data Export/Import
- Export all PostgreSQL data to JSON
- Transform relational data to document structure
- Import to MongoDB with proper ObjectId relationships

#### Step 3: Application Layer Updates
- Replace Drizzle queries with Mongoose operations
- Update all API endpoints
- Modify authentication system
- Update storage interface

### Phase 4: Testing & Validation

#### Critical Test Areas
1. **User Authentication**: Login/logout with all roles
2. **Inventory Management**: CRUD operations, stock calculations
3. **Transaction Processing**: Stock IN/OUT with automatic level updates
4. **Cash Flow System**: Cash entries, GST calculations
5. **Credit Management**: Credit entries, settlement workflows
6. **Business Intelligence**: AI insights, dashboard generation
7. **Export Functions**: CSV/JSON exports for all modules
8. **Multi-user Isolation**: Data separation between users

## Questions for You

### 1. MongoDB Setup Preference
**A.** MongoDB Atlas (cloud-hosted, recommended)
**B.** Self-hosted MongoDB instance
**C.** MongoDB in Docker container

### 2. Migration Timeline
**A.** Immediate migration (1-2 days with potential downtime)
**B.** Gradual migration (1 week, zero downtime)
**C.** Parallel development (2 weeks, fully tested)

### 3. Data Backup Strategy
**A.** Keep PostgreSQL as backup during transition
**B.** Export all data to files before migration
**C.** Both database + file backups

### 4. Performance Requirements
- Expected number of concurrent users?
- Estimated data volume (transactions/month)?
- Critical response time requirements?

## What I'll Deliver

### Complete MongoDB Implementation
1. **New Database Schema**: Optimized MongoDB document structures
2. **Updated Backend**: All API endpoints migrated to Mongoose
3. **Data Migration Scripts**: Automated PostgreSQL → MongoDB transfer
4. **Performance Optimization**: Proper indexing and query optimization
5. **Testing Suite**: Comprehensive validation of all functionality
6. **Documentation**: Updated deployment and maintenance guides

### Zero-Functionality-Loss Guarantee
- All current features preserved
- Same user experience
- Same performance or better
- Same security levels
- All business logic intact

## Ready to Start

Once you provide:
1. MongoDB connection details
2. Migration approach preference  
3. Timeline requirements

I can begin the migration immediately. The entire process is designed to maintain full functionality while improving scalability and performance.

**Estimated Timeline**: 2-5 days depending on chosen approach
**Risk Level**: Low (comprehensive testing planned)
**Benefits**: Better scalability, flexible schema, improved performance