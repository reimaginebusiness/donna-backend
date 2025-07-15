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
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cashEntries = pgTable("cash_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  type: text("type").notNull(), // 'inflow' or 'outflow'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  description: text("description"),
  paymentMethod: text("payment_method").notNull(),
  date: timestamp("date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const creditEntries = pgTable("credit_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  creditType: text("credit_type").notNull(), // 'sale' (receivable) or 'purchase' (payable)
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  customerSupplier: text("customer_supplier").notNull(),
  dueDate: timestamp("due_date").notNull(),
  isSettled: boolean("is_settled").notNull().default(false),
  settlementDate: timestamp("settlement_date"),
  settlementAmount: decimal("settlement_amount", { precision: 10, scale: 2 }),
  paymentMethod: text("payment_method"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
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

// Insert schemas
export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({
  id: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertCashEntrySchema = createInsertSchema(cashEntries).omit({
  id: true,
  createdAt: true,
});

export const insertCreditEntrySchema = z.object({
  creditType: z.enum(["sale", "purchase"]),
  amount: z.string(),
  customerSupplier: z.string(),
  dueDate: z.string().datetime().transform(val => new Date(val)),
  isSettled: z.boolean().default(false),
  settlementDate: z.string().datetime().transform(val => new Date(val)).optional(),
  settlementAmount: z.string().optional(),
  paymentMethod: z.string().optional(),
  description: z.string().optional(),
});

// Types
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type CashEntry = typeof cashEntries.$inferSelect;
export type CreditEntry = typeof creditEntries.$inferSelect;
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type InsertCashEntry = z.infer<typeof insertCashEntrySchema>;
export type InsertCreditEntry = z.infer<typeof insertCreditEntrySchema>;
