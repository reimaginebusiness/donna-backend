import mongoose, { Schema, Document, Types } from 'mongoose';

// User Model
export interface IUser extends Document {
  _id: Types.ObjectId;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'owner' | 'staff' | 'viewer';
  businessRole?: 'owner' | 'staff';
  isActive: boolean;
  emailVerified: boolean;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  
  // Enhanced profile fields
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  
  // Feature access and company info
  featureAccess: string[];
  companyName?: string;
  companyLogo?: string;
  businessType?: string;
  website?: string;
  
  // Staff management fields
  createdByOwner?: string; // For staff users - ID of the owner who created them
  companyId?: string; // Company/owner they belong to
  
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['admin', 'owner', 'staff', 'viewer'], 
    default: 'owner' 
  },
  businessRole: { 
    type: String, 
    enum: ['owner', 'staff'], 
    default: 'owner' 
  },
  isActive: { type: Boolean, default: true },
  emailVerified: { type: Boolean, default: false },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  // Enhanced profile fields
  firstName: String,
  lastName: String,
  phone: String,
  address: String,
  city: String,
  state: String,
  zipCode: String,
  country: { type: String, default: 'India' },
  
  // Feature access and company info
  featureAccess: {
    type: [String],
    default: [
      'daily_entries', 'stock_tracker', 'cash_pulse', 'profit_lens',
      'business_drivers', 'agent_dashboard', 'ai_dashboards', 'generative_ai',
      'admin_panel', 'ai_testing'
    ]
  },
  companyName: String,
  companyLogo: String,
  businessType: String,
  website: String,
  
  // Staff management fields
  createdByOwner: String, // For staff users - ID of the owner who created them
  companyId: String, // Company/owner they belong to
  
  lastLogin: Date
}, {
  timestamps: true
});

UserSchema.index({ username: 1 });
UserSchema.index({ email: 1 });

// Business Profile Model
export interface IBusinessProfile extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessName: string;
  businessType?: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  gstNumber?: string;
  panNumber?: string;
  businessTraits?: string;
  pricingKnowledge: 'none' | 'basic' | 'advanced';
  cashControlLevel: 'poor' | 'basic' | 'good' | 'excellent';
  receivablesTracking: 'none' | 'manual' | 'digital';
  onboardingStatus: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  onboardingChecklist?: string;
  nextFollowUpDate?: Date;
  lastInteraction?: Date;
  onboardingNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessProfileSchema = new Schema<IBusinessProfile>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessName: { type: String, required: true },
  businessType: String,
  contactPerson: String,
  phone: String,
  address: String,
  gstNumber: String,
  panNumber: String,
  businessTraits: String,
  pricingKnowledge: { 
    type: String, 
    enum: ['none', 'basic', 'advanced'], 
    default: 'basic' 
  },
  cashControlLevel: { 
    type: String, 
    enum: ['poor', 'basic', 'good', 'excellent'], 
    default: 'basic' 
  },
  receivablesTracking: { 
    type: String, 
    enum: ['none', 'manual', 'digital'], 
    default: 'manual' 
  },
  onboardingStatus: { 
    type: String, 
    enum: ['not_started', 'in_progress', 'completed', 'blocked'], 
    default: 'not_started' 
  },
  onboardingChecklist: String,
  nextFollowUpDate: Date,
  lastInteraction: Date,
  onboardingNotes: String
}, {
  timestamps: true
});

BusinessProfileSchema.index({ userId: 1 });

// Inventory Item Model
export interface IInventoryItem extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitPrice: number;
  createdAt: Date;
}

const InventoryItemSchema = new Schema<IInventoryItem>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  name: { type: String, required: true },
  category: { type: String, required: true },
  unit: { type: String, required: true },
  currentStock: { type: Number, default: 0 },
  minStock: { type: Number, default: 0 },
  maxStock: { type: Number, default: 0 },
  unitPrice: { type: Number, default: 0 }
}, {
  timestamps: true
});

InventoryItemSchema.index({ userId: 1 });
InventoryItemSchema.index({ category: 1 });

// Transaction Model
export interface ITransaction extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  itemId: any; // Changed to any to handle both ObjectId and numeric IDs
  type: 'in' | 'out';
  quantity: number;
  rate?: number;
  totalValue?: number;
  notes?: string;
  date?: Date;
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  itemId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  type: { type: String, enum: ['in', 'out'], required: true },
  quantity: { type: Number, required: true },
  rate: Number,
  totalValue: Number,
  notes: String,
  date: Date
}, {
  timestamps: true
});

TransactionSchema.index({ userId: 1 });
TransactionSchema.index({ itemId: 1 });
TransactionSchema.index({ date: 1 });

// Cash Entry Model
export interface ICashEntry extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  type: 'inflow' | 'outflow' | 'transfer';
  amount: number;
  category: string;
  description?: string;
  paymentMethod: string;
  customerSupplier?: string;
  tag?: string;
  date: Date;
  isGstEntry: boolean;
  taxableAmount?: number;
  gstRate?: number;
  gstAmount?: number;
  transferFrom?: string;
  transferTo?: string;
  createdAt: Date;
}

const CashEntrySchema = new Schema<ICashEntry>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  type: { type: String, enum: ['inflow', 'outflow', 'transfer', 'profit-impact-only'], required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  description: String,
  paymentMethod: { type: String, required: true },
  customerSupplier: String,
  tag: String,
  date: { type: Date, required: true },
  isGstEntry: { type: Boolean, default: false },
  taxableAmount: Number,
  gstRate: Number,
  gstAmount: Number,
  transferFrom: String,
  transferTo: String
}, {
  timestamps: true
});

CashEntrySchema.index({ userId: 1 });
CashEntrySchema.index({ date: 1 });
CashEntrySchema.index({ type: 1 });

// Credit Entry Model
export interface ICreditEntry extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  creditType: 'sale' | 'purchase';
  amount: number;
  customerSupplier: string;
  category: string;
  date: Date;
  isSettled: boolean;
  settlementDate?: Date;
  settlementAmount: number;
  remainingAmount?: number;
  paymentMethod?: string;
  description?: string;
  purchaseCategory?: 'cogs' | 'assets' | 'others';
  stockItemId?: Types.ObjectId;
  quantity?: number;
  createdAt: Date;
}

const CreditEntrySchema = new Schema<ICreditEntry>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  creditType: { type: String, enum: ['sale', 'purchase'], required: true },
  amount: { type: Number, required: true },
  customerSupplier: { type: String, required: true },
  category: { type: String, required: true },
  date: { type: Date, required: true },
  isSettled: { type: Boolean, default: false },
  settlementDate: Date,
  settlementAmount: { type: Number, default: 0 },
  remainingAmount: Number,
  paymentMethod: String,
  description: String,
  purchaseCategory: { type: String, enum: ['cogs', 'assets', 'others'] },
  stockItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem' },
  quantity: Number
}, {
  timestamps: true
});

CreditEntrySchema.index({ userId: 1 });
CreditEntrySchema.index({ date: 1 });
CreditEntrySchema.index({ creditType: 1 });

// Business Drivers Model
export interface IBusinessDriver extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  date: Date;
  newCustomers: number;
  returningCustomers: number;
  customerFeedback?: string;
  complaintsIssues: number;
  totalOrders: number;
  averageOrderValue: number;
  cancelledOrders: number;
  bulkOrders: number;
  totalInquiries: number;
  inquirySource?: string;
  followUpsMade: number;
  conversionRate: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessDriverSchema = new Schema<IBusinessDriver>({
  userId: { type: Schema.Types.Mixed, required: true }, // Changed to Mixed to handle legacy numeric IDs
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  date: { type: Date, required: true },
  newCustomers: { type: Number, default: 0 },
  returningCustomers: { type: Number, default: 0 },
  customerFeedback: String,
  complaintsIssues: { type: Number, default: 0 },
  totalOrders: { type: Number, default: 0 },
  averageOrderValue: { type: Number, default: 0 },
  cancelledOrders: { type: Number, default: 0 },
  bulkOrders: { type: Number, default: 0 },
  totalInquiries: { type: Number, default: 0 },
  inquirySource: String,
  followUpsMade: { type: Number, default: 0 },
  conversionRate: { type: Number, default: 0 },
  notes: String
}, {
  timestamps: true
});

BusinessDriverSchema.index({ userId: 1 });
BusinessDriverSchema.index({ date: 1 });

// CRM Models
export interface ILead extends Document {
  _id: Types.ObjectId;
  businessName: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail?: string;
  source: 'Website' | 'Referral' | 'Cold Outreach' | 'Social Media' | 'Event' | 'Other';
  status: 'New' | 'Contacted' | 'Qualified' | 'Proposal Sent' | 'Lost';
  notes?: string;
  lastInteractionDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>({
  businessName: { type: String, required: true },
  contactPerson: { type: String, required: true },
  contactPhone: { type: String, required: true },
  contactEmail: String,
  source: {
    type: String,
    enum: ['Website', 'Referral', 'Cold Outreach', 'Social Media', 'Event', 'Other'],
    required: true
  },
  status: {
    type: String,
    enum: ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Lost'],
    default: 'New'
  },
  notes: String,
  lastInteractionDate: Date
}, {
  timestamps: true
});

LeadSchema.index({ status: 1 });
LeadSchema.index({ source: 1 });

// Export Models
export const User = mongoose.model<IUser>('User', UserSchema);
export const BusinessProfile = mongoose.model<IBusinessProfile>('BusinessProfile', BusinessProfileSchema);
export const InventoryItem = mongoose.model<IInventoryItem>('InventoryItem', InventoryItemSchema);
export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
export const CashEntry = mongoose.model<ICashEntry>('CashEntry', CashEntrySchema);
export const CreditEntry = mongoose.model<ICreditEntry>('CreditEntry', CreditEntrySchema);

// Advance Payment Interface
export interface IAdvancePayment extends Document {
  userId: string | Types.ObjectId;
  businessProfileId?: Types.ObjectId;
  amount: number;
  category: string;
  description?: string;
  customerSupplier?: string;
  paymentMethod: string;
  date: Date;
  isSettled: boolean;
  settlementDate?: Date;
  settlementAmount: number;
  remainingAmount?: number;
  originalCashEntryId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

// Advance Payment Schema
const AdvancePaymentSchema = new Schema<IAdvancePayment>({
  userId: { type: Schema.Types.Mixed, required: true },
  businessProfileId: { type: Schema.Types.ObjectId, ref: 'BusinessProfile' },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  description: String,
  customerSupplier: String,
  paymentMethod: { type: String, required: true },
  date: { type: Date, required: true },
  isSettled: { type: Boolean, default: false },
  settlementDate: Date,
  settlementAmount: { type: Number, default: 0 },
  remainingAmount: Number,
  originalCashEntryId: { type: Schema.Types.ObjectId, ref: 'CashEntry' }
}, {
  timestamps: true
});

AdvancePaymentSchema.index({ userId: 1 });
AdvancePaymentSchema.index({ date: 1 });
AdvancePaymentSchema.index({ isSettled: 1 });

export const AdvancePayment = mongoose.model<IAdvancePayment>('AdvancePayment', AdvancePaymentSchema);

export const BusinessDriver = mongoose.model<IBusinessDriver>('BusinessDriver', BusinessDriverSchema);
export const Lead = mongoose.model<ILead>('Lead', LeadSchema);

// Client Model (Onboarded Clients)
export interface IClient extends Document {
  _id: Types.ObjectId;
  businessName: string;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactPhone?: string;
  
  // Additional contacts array
  additionalContacts: {
    name: string;
    email: string;
    phone?: string;
    role?: string;
  }[];
  
  // Operational Context
  financialKnowledgeLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  operationalProblems: string[]; // Array of selected problems
  donnaGoals: string[]; // Array of selected goals
  
  // Training & Status
  status: 'Not started' | 'Under training' | 'Completed' | 'Active' | 'At Risk' | 'Inactive';
  
  // Feature access
  features: string[];
  trainingStartDate?: Date;
  trainingEndDate?: Date;
  trainingDuration?: number; // in days
  trainer?: string;
  
  // Business Details
  industry?: string;
  businessSize: 'Micro' | 'Small' | 'Medium' | 'Large';
  location?: string;
  website?: string;
  
  // Notes and tracking
  notes?: string;
  lastContactDate?: Date;
  nextFollowUpDate?: Date;
  
  // Conversion tracking
  convertedFromLeadId?: Types.ObjectId;
  convertedDate: Date;
  
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema = new Schema<IClient>({
  businessName: { type: String, required: true, unique: true },
  primaryContactName: { type: String, required: true },
  primaryContactEmail: { type: String, required: true },
  primaryContactPhone: String,
  
  additionalContacts: [{
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    role: String
  }],
  
  financialKnowledgeLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    required: true
  },
  
  operationalProblems: [{
    type: String,
    enum: [
      'Cash Flow Management',
      'Inventory Tracking',
      'Customer Payments',
      'Supplier Management',
      'Profit Analysis',
      'Expense Control',
      'Tax Compliance',
      'Financial Reporting',
      'Budget Planning',
      'Debt Management',
      'Investment Decisions',
      'Growth Planning'
    ]
  }],
  
  donnaGoals: [{
    type: String,
    enum: [
      'Improve Cash Flow',
      'Reduce Inventory Costs',
      'Automate Bookkeeping',
      'Better Financial Reports',
      'Track Profitability',
      'Manage Credit Sales',
      'Control Expenses',
      'Tax Optimization',
      'Growth Analytics',
      'Risk Management',
      'Investment Tracking',
      'Compliance Support'
    ]
  }],
  
  status: {
    type: String,
    enum: ['Not started', 'Under training', 'Completed', 'Active', 'At Risk', 'Inactive'],
    default: 'Not started'
  },
  
  // Feature access control
  features: [{
    type: String,
    enum: [
      'Daily entries',
      'Stock tracker', 
      'Cash Pulse',
      'Profit Lens',
      'Business Drivers',
      'Finance Agents',
      'AI dashboards'
    ]
  }],
  
  trainingStartDate: Date,
  trainingEndDate: Date,
  trainingDuration: Number,
  trainer: String,
  
  industry: String,
  businessSize: {
    type: String,
    enum: ['Micro', 'Small', 'Medium', 'Large'],
    default: 'Small'
  },
  location: String,
  website: String,
  
  notes: String,
  lastContactDate: Date,
  nextFollowUpDate: Date,
  
  convertedFromLeadId: { type: Schema.Types.ObjectId, ref: 'Lead' },
  convertedDate: { type: Date, default: Date.now },
  
}, {
  timestamps: true
});

// Create indexes for performance
ClientSchema.index({ businessName: 1 });
ClientSchema.index({ status: 1 });
ClientSchema.index({ trainingStartDate: 1 });
ClientSchema.index({ convertedFromLeadId: 1 });

export const Client = mongoose.model<IClient>('Client', ClientSchema);