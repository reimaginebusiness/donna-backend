import { inventoryItems, transactions, cashEntries, type InventoryItem, type Transaction, type CashEntry, type InsertInventoryItem, type InsertTransaction, type InsertCashEntry } from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc } from "drizzle-orm";

export interface IStorage {
  // Inventory Items
  getInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: number, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined>;
  deleteInventoryItem(id: number): Promise<boolean>;
  
  // Transactions
  getTransactions(): Promise<Transaction[]>;
  getTransactionsByItem(itemId: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  
  // Cash Entries
  getCashEntries(): Promise<CashEntry[]>;
  createCashEntry(entry: InsertCashEntry): Promise<CashEntry>;
  updateCashEntry(id: number, entry: Partial<InsertCashEntry>): Promise<CashEntry | undefined>;
  deleteCashEntry(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // Inventory Items
  async getInventoryItems(): Promise<InventoryItem[]> {
    return await db.select().from(inventoryItems).orderBy(asc(inventoryItems.name));
  }

  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));
    return item || undefined;
  }

  async createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem> {
    const [newItem] = await db
      .insert(inventoryItems)
      .values(item as any)
      .returning();
    return newItem;
  }

  async updateInventoryItem(id: number, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined> {
    const [updatedItem] = await db
      .update(inventoryItems)
      .set(item)
      .where(eq(inventoryItems.id, id))
      .returning();
    return updatedItem || undefined;
  }

  async deleteInventoryItem(id: number): Promise<boolean> {
    const result = await db.delete(inventoryItems).where(eq(inventoryItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Transactions
  async getTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async getTransactionsByItem(itemId: number): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.itemId, itemId))
      .orderBy(desc(transactions.createdAt));
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [newTransaction] = await db
      .insert(transactions)
      .values(transaction as any)
      .returning();
    
    // Update item stock based on transaction type
    if (newTransaction.itemId) {
      const item = await this.getInventoryItem(newTransaction.itemId);
      if (item) {
        const currentStock = parseFloat(item.currentStock);
        const quantity = parseFloat(newTransaction.quantity);
        const newStock = newTransaction.type === 'in' 
          ? currentStock + quantity 
          : currentStock - quantity;
        
        await this.updateInventoryItem(newTransaction.itemId, {
          currentStock: newStock.toString()
        });
      }
    }
    
    return newTransaction;
  }

  // Cash Entries
  async getCashEntries(): Promise<CashEntry[]> {
    return await db.select().from(cashEntries).orderBy(desc(cashEntries.date));
  }

  async createCashEntry(entry: InsertCashEntry): Promise<CashEntry> {
    const [newEntry] = await db
      .insert(cashEntries)
      .values(entry as any)
      .returning();
    return newEntry;
  }

  async updateCashEntry(id: number, entry: Partial<InsertCashEntry>): Promise<CashEntry | undefined> {
    const [updatedEntry] = await db
      .update(cashEntries)
      .set(entry)
      .where(eq(cashEntries.id, id))
      .returning();
    return updatedEntry || undefined;
  }

  async deleteCashEntry(id: number): Promise<boolean> {
    const result = await db.delete(cashEntries).where(eq(cashEntries.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const storage = new DatabaseStorage();
