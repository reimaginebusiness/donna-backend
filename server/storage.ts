import { inventoryItems, transactions, cashEntries, creditEntries, businessDrivers, type InventoryItem, type Transaction, type CashEntry, type CreditEntry, type BusinessDriver, type InsertInventoryItem, type InsertTransaction, type InsertCashEntry, type InsertCreditEntry, type InsertBusinessDriver } from "@shared/schema";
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
  updateTransaction(id: number, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: number): Promise<boolean>;
  
  // Cash Entries
  getCashEntries(): Promise<CashEntry[]>;
  createCashEntry(entry: InsertCashEntry): Promise<CashEntry>;
  updateCashEntry(id: number, entry: Partial<InsertCashEntry>): Promise<CashEntry | undefined>;
  deleteCashEntry(id: number): Promise<boolean>;
  
  // Credit Entries
  getCreditEntries(): Promise<CreditEntry[]>;
  createCreditEntry(entry: InsertCreditEntry): Promise<CreditEntry>;
  updateCreditEntry(id: number, entry: Partial<InsertCreditEntry>): Promise<CreditEntry | undefined>;
  settleCreditEntry(id: number, settlementData: { settlementDate: Date; settlementAmount: number; paymentMethod: string; }): Promise<CreditEntry | undefined>;
  deleteCreditEntry(id: number): Promise<boolean>;
  
  // Business Drivers
  getBusinessDrivers(): Promise<BusinessDriver[]>;
  createBusinessDriver(driver: InsertBusinessDriver): Promise<BusinessDriver>;
  updateBusinessDriver(id: number, driver: Partial<InsertBusinessDriver>): Promise<BusinessDriver | undefined>;
  deleteBusinessDriver(id: number): Promise<boolean>;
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

  async updateTransaction(id: number, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    // First get the original transaction to reverse stock changes
    const [originalTransaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, id));
    
    if (!originalTransaction) {
      return undefined;
    }
    
    // Reverse the original stock update
    if (originalTransaction.itemId) {
      const item = await this.getInventoryItem(originalTransaction.itemId);
      if (item) {
        const currentStock = parseFloat(item.currentStock);
        const originalQuantity = parseFloat(originalTransaction.quantity);
        // Reverse the original stock update
        const reversedStock = originalTransaction.type === 'in' 
          ? currentStock - originalQuantity 
          : currentStock + originalQuantity;
        
        await this.updateInventoryItem(originalTransaction.itemId, {
          currentStock: reversedStock.toString()
        });
      }
    }
    
    // Update the transaction
    const [updatedTransaction] = await db
      .update(transactions)
      .set(transaction)
      .where(eq(transactions.id, id))
      .returning();
    
    if (!updatedTransaction) {
      return undefined;
    }
    
    // Apply the new stock update
    if (updatedTransaction.itemId) {
      const item = await this.getInventoryItem(updatedTransaction.itemId);
      if (item) {
        const currentStock = parseFloat(item.currentStock);
        const newQuantity = parseFloat(updatedTransaction.quantity);
        const newStock = updatedTransaction.type === 'in' 
          ? currentStock + newQuantity 
          : currentStock - newQuantity;
        
        await this.updateInventoryItem(updatedTransaction.itemId, {
          currentStock: newStock.toString()
        });
      }
    }
    
    return updatedTransaction;
  }

  async deleteTransaction(id: number): Promise<boolean> {
    // First get the transaction to reverse the stock update
    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, id));
    
    if (transaction && transaction.itemId) {
      const item = await this.getInventoryItem(transaction.itemId);
      if (item) {
        const currentStock = parseFloat(item.currentStock);
        const quantity = parseFloat(transaction.quantity);
        // Reverse the stock update
        const newStock = transaction.type === 'in' 
          ? currentStock - quantity 
          : currentStock + quantity;
        
        await this.updateInventoryItem(transaction.itemId, {
          currentStock: newStock.toString()
        });
      }
    }
    
    const result = await db.delete(transactions).where(eq(transactions.id, id));
    return (result.rowCount ?? 0) > 0;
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

  // Credit Entries
  async getCreditEntries(): Promise<CreditEntry[]> {
    return await db.select().from(creditEntries).orderBy(desc(creditEntries.createdAt));
  }

  async createCreditEntry(entry: InsertCreditEntry): Promise<CreditEntry> {
    const [newEntry] = await db
      .insert(creditEntries)
      .values(entry as any)
      .returning();
    return newEntry;
  }

  async updateCreditEntry(id: number, entry: Partial<InsertCreditEntry>): Promise<CreditEntry | undefined> {
    const [updatedEntry] = await db
      .update(creditEntries)
      .set(entry)
      .where(eq(creditEntries.id, id))
      .returning();
    return updatedEntry || undefined;
  }

  async settleCreditEntry(id: number, settlementData: { settlementDate: Date; settlementAmount: number; paymentMethod: string; }): Promise<CreditEntry | undefined> {
    // Get the current credit entry
    const [currentEntry] = await db
      .select()
      .from(creditEntries)
      .where(eq(creditEntries.id, id));

    if (!currentEntry) return undefined;

    const originalAmount = parseFloat(currentEntry.amount);
    const previousSettlement = parseFloat(currentEntry.settlementAmount || "0");
    const newSettlement = previousSettlement + settlementData.settlementAmount;
    const remainingAmount = originalAmount - newSettlement;
    const isFullySettled = remainingAmount <= 0;

    // Update the credit entry
    const [settledEntry] = await db
      .update(creditEntries)
      .set({
        isSettled: isFullySettled,
        settlementDate: settlementData.settlementDate,
        settlementAmount: newSettlement.toString(),
        remainingAmount: remainingAmount.toString(),
        paymentMethod: settlementData.paymentMethod
      })
      .where(eq(creditEntries.id, id))
      .returning();

    // Create a corresponding cash entry based on category
    // Sales category -> inflow (receivables collection)
    // COGS, Operating Expenses, Assets, Others -> outflow (payables payment)
    const isReceivable = currentEntry.category === "Sales";
    const cashEntryType = isReceivable ? "inflow" : "outflow";
    const cashEntryCategory = isReceivable ? currentEntry.category : currentEntry.category; // Keep original category for tracking
    const cashEntryDescription = isReceivable 
      ? `Collection from ${currentEntry.customerSupplier} - ${currentEntry.description || "Credit settlement"}`
      : `Payment to ${currentEntry.customerSupplier} - ${currentEntry.description || "Credit settlement"}`;

    await db
      .insert(cashEntries)
      .values({
        type: cashEntryType,
        amount: settlementData.settlementAmount.toString(),
        category: cashEntryCategory,
        description: cashEntryDescription,
        paymentMethod: settlementData.paymentMethod,
        date: settlementData.settlementDate
      });

    return settledEntry || undefined;
  }

  async deleteCreditEntry(id: number): Promise<boolean> {
    const result = await db.delete(creditEntries).where(eq(creditEntries.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Business Drivers
  async getBusinessDrivers(): Promise<BusinessDriver[]> {
    try {
      return await db.select().from(businessDrivers).orderBy(desc(businessDrivers.date));
    } catch (error) {
      console.error('Error fetching business drivers:', error);
      return [];
    }
  }

  async createBusinessDriver(driver: InsertBusinessDriver): Promise<BusinessDriver> {
    try {
      const [newDriver] = await db.insert(businessDrivers).values(driver as any).returning();
      return newDriver;
    } catch (error) {
      console.error('Error creating business driver:', error);
      throw error;
    }
  }

  async updateBusinessDriver(id: number, driver: Partial<InsertBusinessDriver>): Promise<BusinessDriver | undefined> {
    try {
      const [updatedDriver] = await db
        .update(businessDrivers)
        .set({ ...driver, updatedAt: new Date() })
        .where(eq(businessDrivers.id, id))
        .returning();
      return updatedDriver || undefined;
    } catch (error) {
      console.error('Error updating business driver:', error);
      return undefined;
    }
  }

  async deleteBusinessDriver(id: number): Promise<boolean> {
    try {
      const result = await db.delete(businessDrivers).where(eq(businessDrivers.id, id));
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error deleting business driver:', error);
      return false;
    }
  }
}

export const storage = new DatabaseStorage();
