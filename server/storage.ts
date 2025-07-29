import { 
  users, 
  businessProfiles, 
  inventoryItems, 
  transactions, 
  cashEntries, 
  creditEntries, 
  advancePayments,
  businessDrivers,
  leads,
  clients,
  onboardingProfiles,
  actionItems,
  type User, 
  type BusinessProfile, 
  type InventoryItem, 
  type Transaction, 
  type CashEntry, 
  type CreditEntry, 
  type AdvancePayment,
  type BusinessDriver,
  type Lead,
  type Client,
  type OnboardingProfile,
  type ActionItem,
  type InsertUser, 
  type InsertBusinessProfile, 
  type InsertInventoryItem, 
  type InsertTransaction, 
  type InsertCashEntry, 
  type InsertCreditEntry, 
  type InsertAdvancePayment,
  type InsertBusinessDriver,
  type InsertLead,
  type InsertClient,
  type InsertOnboardingProfile,
  type InsertActionItem,
  DEFAULT_IMPLEMENTATION_STAGES
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import createMemoryStore from "memorystore";

const PostgresSessionStore = connectPg(session);
const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // Session store
  sessionStore: any;
  
  // Users
  getAllUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  updateUserLastLogin(id: number): Promise<void>;
  deleteUser(id: number): Promise<boolean>;
  changeUserPassword(id: number, currentPassword: string, newPassword: string): Promise<boolean>;
  getUsers(): Promise<User[]>;
  
  // Business Profiles
  getBusinessProfiles(userId?: number): Promise<BusinessProfile[]>;
  getBusinessProfile(id: number): Promise<BusinessProfile | undefined>;
  getUserBusinessProfile(userId: number): Promise<BusinessProfile | undefined>;
  createBusinessProfile(profile: InsertBusinessProfile): Promise<BusinessProfile>;
  updateBusinessProfile(id: number, profile: Partial<InsertBusinessProfile>): Promise<BusinessProfile | undefined>;
  deleteBusinessProfile(id: number): Promise<boolean>;
  
  // Inventory Items
  getInventoryItems(userId?: number): Promise<InventoryItem[]>;
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: number, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined>;
  deleteInventoryItem(id: number): Promise<boolean>;
  
  // Transactions
  getTransactions(userId?: number): Promise<Transaction[]>;
  getTransactionsByItem(itemId: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: number, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: number): Promise<boolean>;
  
  // Cash Entries
  getCashEntries(userId?: number): Promise<CashEntry[]>;
  createCashEntry(entry: InsertCashEntry): Promise<CashEntry>;
  updateCashEntry(id: number, entry: Partial<InsertCashEntry>): Promise<CashEntry | undefined>;
  deleteCashEntry(id: number): Promise<boolean>;
  
  // Credit Entries
  getCreditEntries(userId?: number): Promise<CreditEntry[]>;
  createCreditEntry(entry: InsertCreditEntry): Promise<CreditEntry>;
  updateCreditEntry(id: number, entry: Partial<InsertCreditEntry>): Promise<CreditEntry | undefined>;
  settleCreditEntry(id: number, settlementData: { settlementDate: Date; settlementAmount: number; paymentMethod: string; }): Promise<CreditEntry | undefined>;
  deleteCreditEntry(id: number): Promise<boolean>;
  
  // Business Drivers
  getBusinessDrivers(userId?: number): Promise<BusinessDriver[]>;
  createBusinessDriver(driver: InsertBusinessDriver): Promise<BusinessDriver>;
  updateBusinessDriver(id: number, driver: Partial<InsertBusinessDriver>): Promise<BusinessDriver | undefined>;
  deleteBusinessDriver(id: number): Promise<boolean>;
  
  // CRM - Leads
  getLeads(): Promise<Lead[]>;
  createLead(lead: InsertLead): Promise<Lead>;
  convertLeadToClient(leadId: string): Promise<Client>;
  
  // CRM - Clients
  getClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  
  // CRM - Onboarding
  getOnboardingProfiles(): Promise<OnboardingProfile[]>;
  getOnboardingProfile(clientId: string): Promise<OnboardingProfile | undefined>;
  createOnboardingProfile(profile: InsertOnboardingProfile): Promise<OnboardingProfile>;
  updateOnboardingProfile(clientId: string, profile: Partial<InsertOnboardingProfile>): Promise<OnboardingProfile | undefined>;
  
  // CRM - Action Items
  getActionItems(): Promise<ActionItem[]>;
  createActionItem(item: InsertActionItem): Promise<ActionItem>;
  updateActionItem(id: string, item: Partial<InsertActionItem>): Promise<ActionItem | undefined>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    // Check if we have a pool in the db object; if not, use a different session store
    try {
      if ((db as any).pool) {
        this.sessionStore = new PostgresSessionStore({ 
          pool: (db as any).pool, 
          createTableIfMissing: true 
        });
      } else {
        // For serverless databases without pool, use memory store
        this.sessionStore = new MemoryStore({
          checkPeriod: 86400000, // prune expired entries every 24h
        });
      }
    } catch (error) {
      console.log('Using memory session store');
      this.sessionStore = new MemoryStore({
        checkPeriod: 86400000,
      });
    }
  }

  // Users
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(asc(users.username));
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db
      .insert(users)
      .values(user as any)
      .returning();
    return newUser;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }

  async updateUserLastLogin(id: number): Promise<void> {
    await db
      .update(users)
      .set({ lastLogin: new Date() })
      .where(eq(users.id, id));
  }

  async deleteUser(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUsers(): Promise<User[]> {
    return this.getAllUsers();
  }

  async changeUserPassword(id: number, currentPassword: string, newPassword: string): Promise<boolean> {
    // First get the user to verify current password
    const user = await this.getUser(id);
    if (!user) {
      return false;
    }

    // Import password comparison functions (these should be available from auth.ts)
    const { scrypt, randomBytes, timingSafeEqual } = await import("crypto");
    const { promisify } = await import("util");
    const scryptAsync = promisify(scrypt);

    // Verify current password
    try {
      const [hashed, salt] = user.password.split(".");
      const hashedBuf = Buffer.from(hashed, "hex");
      const suppliedBuf = (await scryptAsync(currentPassword, salt, 64)) as Buffer;
      const passwordMatches = timingSafeEqual(hashedBuf, suppliedBuf);
      
      if (!passwordMatches) {
        return false;
      }

      // Hash new password
      const newSalt = randomBytes(16).toString("hex");
      const newHashedBuf = (await scryptAsync(newPassword, newSalt, 64)) as Buffer;
      const newHashedPassword = `${newHashedBuf.toString("hex")}.${newSalt}`;

      // Update password
      await db
        .update(users)
        .set({ password: newHashedPassword, updatedAt: new Date() })
        .where(eq(users.id, id));

      return true;
    } catch (error) {
      console.error('Error changing password:', error);
      return false;
    }
  }

  // Business Profiles
  async getBusinessProfiles(userId?: number): Promise<BusinessProfile[]> {
    if (userId) {
      return await db.select().from(businessProfiles)
        .where(eq(businessProfiles.userId, userId))
        .orderBy(asc(businessProfiles.businessName));
    }
    return await db.select().from(businessProfiles)
      .orderBy(asc(businessProfiles.businessName));
  }

  async getBusinessProfile(id: number): Promise<BusinessProfile | undefined> {
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, id));
    return profile || undefined;
  }

  async getUserBusinessProfile(userId: number): Promise<BusinessProfile | undefined> {
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.userId, userId));
    return profile || undefined;
  }

  async createBusinessProfile(profile: InsertBusinessProfile): Promise<BusinessProfile> {
    const [newProfile] = await db
      .insert(businessProfiles)
      .values(profile as any)
      .returning();
    return newProfile;
  }

  async updateBusinessProfile(id: number, profile: Partial<InsertBusinessProfile>): Promise<BusinessProfile | undefined> {
    const [updatedProfile] = await db
      .update(businessProfiles)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(businessProfiles.id, id))
      .returning();
    return updatedProfile || undefined;
  }

  async deleteBusinessProfile(id: number): Promise<boolean> {
    const result = await db.delete(businessProfiles).where(eq(businessProfiles.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  // Inventory Items
  async getInventoryItems(userId?: number): Promise<InventoryItem[]> {
    if (userId) {
      return await db.select().from(inventoryItems)
        .where(eq(inventoryItems.userId, userId))
        .orderBy(asc(inventoryItems.name));
    }
    return await db.select().from(inventoryItems)
      .orderBy(asc(inventoryItems.name));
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
  async getTransactions(userId?: number): Promise<Transaction[]> {
    if (userId) {
      return await db.select().from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.createdAt));
    }
    return await db.select().from(transactions)
      .orderBy(desc(transactions.createdAt));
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
  async getCashEntries(userId?: number): Promise<CashEntry[]> {
    if (userId) {
      return await db.select().from(cashEntries)
        .where(eq(cashEntries.userId, userId))
        .orderBy(desc(cashEntries.date));
    }
    return await db.select().from(cashEntries)
      .orderBy(desc(cashEntries.date));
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
  async getCreditEntries(userId?: number): Promise<CreditEntry[]> {
    if (userId) {
      return await db.select().from(creditEntries)
        .where(eq(creditEntries.userId, userId))
        .orderBy(desc(creditEntries.createdAt));
    }
    return await db.select().from(creditEntries)
      .orderBy(desc(creditEntries.createdAt));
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
  async getBusinessDrivers(userId?: number): Promise<BusinessDriver[]> {
    try {
      if (userId) {
        return await db.select().from(businessDrivers)
          .where(eq(businessDrivers.userId, userId))
          .orderBy(desc(businessDrivers.date));
      }
      return await db.select().from(businessDrivers)
        .orderBy(desc(businessDrivers.date));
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

  // CRM - Leads Implementation
  async getLeads(): Promise<Lead[]> {
    try {
      return await db.select().from(leads).orderBy(desc(leads.createdAt));
    } catch (error) {
      console.error('Error fetching leads:', error);
      return [];
    }
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    try {
      const [newLead] = await db.insert(leads).values(lead as any).returning();
      return newLead;
    } catch (error) {
      console.error('Error creating lead:', error);
      throw error;
    }
  }

  async convertLeadToClient(leadId: string): Promise<Client> {
    try {
      // Get the lead first
      const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
      if (!lead) {
        throw new Error('Lead not found');
      }

      // Create client from lead data
      const clientData: InsertClient = {
        businessName: lead.businessName,
        subscriptionPlan: 'Basic',
        customerStatus: 'Active',
        contacts: [
          {
            name: lead.contactPerson,
            role: 'Primary Contact',
            phone: lead.contactPhone,
            email: lead.contactEmail || '',
            isPrimary: true
          }
        ],
        operationalProblems: [],
        donnaGoals: [],
        onboardingStartDate: new Date(),
        expectedGoLiveDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        onboardingCompletionDate: null,
        notes: lead.notes || ''
      };

      const [client] = await db.insert(clients).values(clientData as any).returning();

      // Create onboarding profile
      const onboardingData: InsertOnboardingProfile = {
        clientId: client.id,
        implementationStages: DEFAULT_IMPLEMENTATION_STAGES,
        overallStatus: 'Not Started',
        notes: `Converted from lead: ${lead.businessName}`
      };

      await db.insert(onboardingProfiles).values(onboardingData as any);

      // Delete the lead (optional - you might want to keep it for tracking)
      // await db.delete(leads).where(eq(leads.id, leadId));

      return client;
    } catch (error) {
      console.error('Error converting lead to client:', error);
      throw error;
    }
  }

  // CRM - Clients Implementation
  async getClients(): Promise<Client[]> {
    try {
      return await db.select().from(clients).orderBy(desc(clients.createdAt));
    } catch (error) {
      console.error('Error fetching clients:', error);
      return [];
    }
  }

  async getClient(id: string): Promise<Client | undefined> {
    try {
      const [client] = await db.select().from(clients).where(eq(clients.id, id));
      return client || undefined;
    } catch (error) {
      console.error('Error fetching client:', error);
      return undefined;
    }
  }

  async createClient(client: InsertClient): Promise<Client> {
    try {
      const [newClient] = await db.insert(clients).values(client as any).returning();
      
      // Auto-create onboarding profile
      const onboardingData: InsertOnboardingProfile = {
        clientId: newClient.id,
        implementationStages: DEFAULT_IMPLEMENTATION_STAGES,
        overallStatus: 'Not Started',
        notes: `Onboarding profile created for ${newClient.businessName}`
      };

      await db.insert(onboardingProfiles).values(onboardingData as any);
      
      return newClient;
    } catch (error) {
      console.error('Error creating client:', error);
      throw error;
    }
  }

  async updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined> {
    try {
      const [updatedClient] = await db
        .update(clients)
        .set({ ...client, updatedAt: new Date() })
        .where(eq(clients.id, id))
        .returning();
      return updatedClient || undefined;
    } catch (error) {
      console.error('Error updating client:', error);
      return undefined;
    }
  }

  // CRM - Onboarding Implementation
  async getOnboardingProfiles(): Promise<OnboardingProfile[]> {
    try {
      return await db.select().from(onboardingProfiles).orderBy(desc(onboardingProfiles.createdAt));
    } catch (error) {
      console.error('Error fetching onboarding profiles:', error);
      return [];
    }
  }

  async getOnboardingProfile(clientId: string): Promise<OnboardingProfile | undefined> {
    try {
      const [profile] = await db.select().from(onboardingProfiles).where(eq(onboardingProfiles.clientId, clientId));
      return profile || undefined;
    } catch (error) {
      console.error('Error fetching onboarding profile:', error);
      return undefined;
    }
  }

  async createOnboardingProfile(profile: InsertOnboardingProfile): Promise<OnboardingProfile> {
    try {
      const [newProfile] = await db.insert(onboardingProfiles).values(profile as any).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating onboarding profile:', error);
      throw error;
    }
  }

  async updateOnboardingProfile(clientId: string, profile: Partial<InsertOnboardingProfile>): Promise<OnboardingProfile | undefined> {
    try {
      // Convert date fields to strings for database compatibility
      const updateData = { 
        ...profile, 
        updatedAt: new Date(),
        onboardingStartDate: profile.onboardingStartDate ? profile.onboardingStartDate.toISOString() : undefined,
        actualCompletionDate: profile.actualCompletionDate ? profile.actualCompletionDate.toISOString() : undefined
      };
      
      const [updatedProfile] = await db
        .update(onboardingProfiles)
        .set(updateData as any)
        .where(eq(onboardingProfiles.clientId, clientId))
        .returning();
      return updatedProfile || undefined;
    } catch (error) {
      console.error('Error updating onboarding profile:', error);
      return undefined;
    }
  }

  // CRM - Action Items Implementation
  async getActionItems(): Promise<ActionItem[]> {
    try {
      return await db.select().from(actionItems).orderBy(desc(actionItems.createdAt));
    } catch (error) {
      console.error('Error fetching action items:', error);
      return [];
    }
  }

  async createActionItem(item: InsertActionItem): Promise<ActionItem> {
    try {
      const [newItem] = await db.insert(actionItems).values(item as any).returning();
      return newItem;
    } catch (error) {
      console.error('Error creating action item:', error);
      throw error;
    }
  }

  async updateActionItem(id: string, item: Partial<InsertActionItem>): Promise<ActionItem | undefined> {
    try {
      // Convert date fields to strings for database compatibility
      const updateData = { 
        ...item, 
        updatedAt: new Date(),
        dueDate: item.dueDate ? item.dueDate.toISOString() : undefined,
        completedDate: item.completedDate ? item.completedDate.toISOString() : undefined
      };
      
      const [updatedItem] = await db
        .update(actionItems)
        .set(updateData as any)
        .where(eq(actionItems.id, id))
        .returning();
      return updatedItem || undefined;
    } catch (error) {
      console.error('Error updating action item:', error);
      return undefined;
    }
  }
}

export const storage = new DatabaseStorage();
