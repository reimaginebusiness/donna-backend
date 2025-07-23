import { pgTable, text, integer, timestamp, decimal, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const inventoryItems = pgTable("inventory_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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

export const businessDrivers = pgTable("business_drivers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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
export const inventoryItemsRelations = relations(inventoryItems, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  item: one(inventoryItems, {
    fields: [transactions.itemId],
    references: [inventoryItems.id],
  }),
}));

export const creditEntriesRelations = relations(creditEntries, ({ one }) => ({
  stockItem: one(inventoryItems, {
    fields: [creditEntries.stockItemId],
    references: [inventoryItems.id],
  }),
}));

// Insert schemas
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
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type CashEntry = typeof cashEntries.$inferSelect;
export type CreditEntry = typeof creditEntries.$inferSelect;
export type BusinessDriver = typeof businessDrivers.$inferSelect;

export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type InsertCashEntry = z.infer<typeof insertCashEntrySchema>;
export type InsertCreditEntry = z.infer<typeof insertCreditEntrySchema>;
export type InsertBusinessDriver = z.infer<typeof insertBusinessDriverSchema>;
