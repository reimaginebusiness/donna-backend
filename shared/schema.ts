import { pgTable, text, integer, timestamp, decimal, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const inventoryItems = pgTable("inventory_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  businessProfileId: integer("business_profile_id").references(() => businessProfiles.id),
  name: text("name").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull(),
  currentStock: decimal("current_stock", { precision: 10, scale: 2 }).notNull().default("0"),
  minStock: decimal("min_stock", { precision: 10, scale: 2 }).notNull().default("0"),
  maxStock: decimal("max_stock", { precision: 10, scale: 2 }).notNull().default("0"),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  businessProfileId: integer("business_profile_id").references(() => businessProfiles.id),
  itemId: integer("item_id").references(() => inventoryItems.id),
  type: text("type").notNull(), // 'in' or 'out'
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  rate: decimal("rate", { precision: 10, scale: 2 }), // Purchase rate for stock-in transactions
  totalValue: decimal("total_value", { precision: 10, scale: 2 }), // Auto-calculated: quantity * rate
  notes: text("notes"),
  date: timestamp("date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cashEntries = pgTable("cash_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  businessProfileId: integer("business_profile_id").references(() => businessProfiles.id),
  type: text("type").notNull(), // 'inflow' or 'outflow'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  description: text("description"),
  paymentMethod: text("payment_method").notNull(),
  customerSupplier: text("customer_supplier"), // For party name (optional)
  tag: text("tag"), // For categorization/tagging
  date: timestamp("date").notNull(),
  
  // GST fields
  isGstEntry: boolean("is_gst_entry").default(false),
  taxableAmount: decimal("taxable_amount", { precision: 10, scale: 2 }),
  gstRate: decimal("gst_rate", { precision: 5, scale: 2 }), // percentage
  gstAmount: decimal("gst_amount", { precision: 10, scale: 2 }),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const creditEntries = pgTable("credit_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  businessProfileId: integer("business_profile_id").references(() => businessProfiles.id),
  creditType: text("credit_type").notNull(), // 'sale' (receivable) or 'purchase' (payable)
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  customerSupplier: text("customer_supplier").notNull(),
  category: text("category").notNull(),
  date: timestamp("date").notNull(),
  isSettled: boolean("is_settled").notNull().default(false),
  settlementDate: timestamp("settlement_date"),
  settlementAmount: decimal("settlement_amount", { precision: 10, scale: 2 }).default("0"),
  remainingAmount: decimal("remaining_amount", { precision: 10, scale: 2 }),
  paymentMethod: text("payment_method"),
  description: text("description"),
  
  // New fields for purchase categorization
  purchaseCategory: text("purchase_category"), // 'cogs', 'assets', 'others' - only for purchase type
  stockItemId: integer("stock_item_id").references(() => inventoryItems.id), // for COGS purchases
  quantity: decimal("quantity", { precision: 10, scale: 2 }), // for COGS purchases
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Users table for authentication and role management
export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(), // hashed
  role: text("role").notNull().default("business_user"), // 'admin', 'business_user', 'viewer'
  isActive: boolean("is_active").notNull().default(true),
  emailVerified: boolean("email_verified").default(false),
  emailVerificationToken: text("email_verification_token"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  lastLogin: timestamp("last_login"),
  // Feature access permissions (array of feature names)
  featureAccess: text("feature_access").array().default([
    "daily_entries", "stock_tracker", "cash_pulse", "profit_lens", 
    "business_drivers", "agent_dashboard", "ai_dashboards", "generative_ai"
  ]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Business profiles for each user
export const businessProfiles = pgTable("business_profiles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id).notNull(),
  businessName: text("business_name").notNull(),
  businessType: text("business_type"), // 'retail', 'service', 'manufacturing', etc.
  contactPerson: text("contact_person"),
  phone: text("phone"),
  address: text("address"),
  gstNumber: text("gst_number"),
  panNumber: text("pan_number"),
  
  // Business characteristics for AI insights
  businessTraits: text("business_traits"), // JSON string with traits like manual_register, excel_user, etc.
  pricingKnowledge: text("pricing_knowledge").default("basic"), // 'none', 'basic', 'advanced'
  cashControlLevel: text("cash_control_level").default("basic"), // 'poor', 'basic', 'good', 'excellent'
  receivablesTracking: text("receivables_tracking").default("manual"), // 'none', 'manual', 'digital'
  
  // Onboarding status
  onboardingStatus: text("onboarding_status").default("not_started"), // 'not_started', 'in_progress', 'completed', 'blocked'
  onboardingChecklist: text("onboarding_checklist"), // JSON string with checklist items
  nextFollowUpDate: timestamp("next_followup_date"),
  lastInteraction: timestamp("last_interaction"),
  onboardingNotes: text("onboarding_notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const businessDrivers = pgTable("business_drivers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id),
  businessProfileId: integer("business_profile_id").references(() => businessProfiles.id),
  date: timestamp("date").notNull(),
  
  // Customers
  newCustomers: integer("new_customers").default(0),
  returningCustomers: integer("returning_customers").default(0),
  customerFeedback: text("customer_feedback"),
  complaintsIssues: integer("complaints_issues").default(0),
  
  // Orders & Sales
  totalOrders: integer("total_orders").default(0),
  averageOrderValue: decimal("average_order_value", { precision: 10, scale: 2 }).default("0"),
  cancelledOrders: integer("cancelled_orders").default(0),
  bulkOrders: integer("bulk_orders").default(0),
  
  // Inquiries & Leads
  totalInquiries: integer("total_inquiries").default(0),
  inquirySource: text("inquiry_source"),
  followUpsMade: integer("followups_made").default(0),
  conversionRate: decimal("conversion_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Additional Notes
  notes: text("notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  businessProfiles: many(businessProfiles),
  inventoryItems: many(inventoryItems),
  transactions: many(transactions),
  cashEntries: many(cashEntries),
  creditEntries: many(creditEntries),
  businessDrivers: many(businessDrivers),
}));

export const businessProfilesRelations = relations(businessProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [businessProfiles.userId],
    references: [users.id],
  }),
  inventoryItems: many(inventoryItems),
  transactions: many(transactions),
  cashEntries: many(cashEntries),
  creditEntries: many(creditEntries),
  businessDrivers: many(businessDrivers),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ one, many }) => ({
  user: one(users, {
    fields: [inventoryItems.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [inventoryItems.businessProfileId],
    references: [businessProfiles.id],
  }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [transactions.businessProfileId],
    references: [businessProfiles.id],
  }),
  item: one(inventoryItems, {
    fields: [transactions.itemId],
    references: [inventoryItems.id],
  }),
}));

export const cashEntriesRelations = relations(cashEntries, ({ one }) => ({
  user: one(users, {
    fields: [cashEntries.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [cashEntries.businessProfileId],
    references: [businessProfiles.id],
  }),
}));

export const creditEntriesRelations = relations(creditEntries, ({ one }) => ({
  user: one(users, {
    fields: [creditEntries.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [creditEntries.businessProfileId],
    references: [businessProfiles.id],
  }),
  stockItem: one(inventoryItems, {
    fields: [creditEntries.stockItemId],
    references: [inventoryItems.id],
  }),
}));

export const businessDriversRelations = relations(businessDrivers, ({ one }) => ({
  user: one(users, {
    fields: [businessDrivers.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [businessDrivers.businessProfileId],
    references: [businessProfiles.id],
  }),
}));

// Available features that can be controlled
export const AVAILABLE_FEATURES = [
  "daily_entries",
  "stock_tracker", 
  "cash_pulse",
  "profit_lens",
  "business_drivers",
  "agent_dashboard",
  "ai_dashboards", 
  "generative_ai",
  "admin_panel",
  "ai_testing"
] as const;

export type FeatureName = typeof AVAILABLE_FEATURES[number];

// Feature display names for UI
export const FEATURE_DISPLAY_NAMES: Record<FeatureName, string> = {
  daily_entries: "Daily Entries",
  stock_tracker: "Stock Tracker",
  cash_pulse: "Cash Pulse",
  profit_lens: "Profit Lens", 
  business_drivers: "Business Drivers",
  agent_dashboard: "Agent Dashboard",
  ai_dashboards: "AI Dashboards",
  generative_ai: "Generative AI",
  admin_panel: "Admin Panel",
  ai_testing: "AI Testing"
};

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
}).extend({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "business_user", "viewer"]).default("business_user"),
});

export const insertBusinessProfileSchema = createInsertSchema(businessProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  businessName: z.string().min(1, "Business name is required"),
  onboardingStatus: z.enum(["not_started", "in_progress", "completed", "blocked"]).default("not_started"),
  pricingKnowledge: z.enum(["none", "basic", "advanced"]).default("basic"),
  cashControlLevel: z.enum(["poor", "basic", "good", "excellent"]).default("basic"),
  receivablesTracking: z.enum(["none", "manual", "digital"]).default("manual"),
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({
  id: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  totalValue: true, // Auto-calculated field
}).extend({
  date: z.union([
    z.date(),
    z.string().transform(val => new Date(val))
  ]).optional(),
  rate: z.string().optional().transform(str => str ? str : null),
  quantity: z.string().min(1, "Quantity is required"),
});

export const insertCashEntrySchema = createInsertSchema(cashEntries).omit({
  id: true,
  createdAt: true,
}).extend({
  date: z.union([
    z.date(),
    z.string().transform(val => new Date(val))
  ]).optional(),
  isGstEntry: z.boolean().default(false),
  taxableAmount: z.string().optional(),
  gstRate: z.string().optional(),
  gstAmount: z.string().optional(),
});

export const insertCreditEntrySchema = z.object({
  creditType: z.enum(["sale", "purchase"]),
  amount: z.string(),
  customerSupplier: z.string(),
  category: z.string(),
  date: z.union([
    z.date(),
    z.string().transform(val => new Date(val))
  ]),
  isSettled: z.boolean().default(false),
  settlementDate: z.union([
    z.date(),
    z.string().transform(val => new Date(val))
  ]).optional(),
  settlementAmount: z.string().optional(),
  paymentMethod: z.string().optional(),
  description: z.string().optional(),
  
  // New fields for purchase categorization
  purchaseCategory: z.enum(["cogs", "assets", "others"]).optional(),
  stockItemId: z.number().optional(),
  quantity: z.string().optional(),
});

export const insertBusinessDriverSchema = z.object({
  date: z.string().transform(val => new Date(val)),
  newCustomers: z.number().int().optional(),
  returningCustomers: z.number().int().optional(),
  customerFeedback: z.string().optional(),
  complaintsIssues: z.number().int().optional(),
  totalOrders: z.number().int().optional(),
  averageOrderValue: z.string().optional(),
  cancelledOrders: z.number().int().optional(),
  bulkOrders: z.number().int().optional(),
  totalInquiries: z.number().int().optional(),
  inquirySource: z.string().optional(),
  followUpsMade: z.number().int().optional(),
  conversionRate: z.string().optional(),
  notes: z.string().optional(),
});

// Types
export type User = typeof users.$inferSelect;
export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type CashEntry = typeof cashEntries.$inferSelect;
export type CreditEntry = typeof creditEntries.$inferSelect;
export type BusinessDriver = typeof businessDrivers.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type InsertCashEntry = z.infer<typeof insertCashEntrySchema>;
export type InsertCreditEntry = z.infer<typeof insertCreditEntrySchema>;
export type InsertBusinessDriver = z.infer<typeof insertBusinessDriverSchema>;
