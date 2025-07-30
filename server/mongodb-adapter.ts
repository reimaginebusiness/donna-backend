import { MongoDBStorage } from './mongodb-storage';
import { connectMongoDB } from './mongodb-connection';
import { User } from './mongodb-models';
import bcrypt from 'bcrypt';
import type { 
  User as UserType, BusinessProfile, InventoryItem, Transaction, CashEntry, CreditEntry, AdvancePayment, BusinessDriver, Lead,
  InsertUser, InsertBusinessProfile, InsertInventoryItem, InsertTransaction, InsertCashEntry, InsertCreditEntry, InsertAdvancePayment, InsertBusinessDriver, InsertLead
} from '@shared/schema';
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

// Initialize MongoDB connection
connectMongoDB();

export class MongoDBAdapter {
  private mongoStorage = new MongoDBStorage();
  public sessionStore = new MemoryStore();

  // Helper to convert string ID to MongoDB ObjectId format
  private parseId(id: string | number): string {
    const stringId = typeof id === 'number' ? id.toString() : id;
    
    // If it's a valid ObjectId format (24 hex characters), return as-is
    if (/^[0-9a-fA-F]{24}$/.test(stringId)) {
      return stringId;
    }
    
    // For numeric IDs (legacy), we need to find by a different approach
    if (/^\d+$/.test(stringId)) {
      console.log(`Legacy numeric ID detected: ${stringId}, using findOne approach`);
      return stringId;
    }
    
    return stringId;
  }

  // Helper to convert MongoDB document to PostgreSQL format
  private convertUser(user: any): User {
    return {
      id: user._id.toString(), // Keep ObjectId as string to work with session serialization
      username: user.username,
      email: user.email,
      password: user.password,
      role: user.role,
      businessRole: user.businessRole || user.role, // Map businessRole for role-based access control
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      emailVerificationToken: user.emailVerificationToken || null,
      passwordResetToken: user.passwordResetToken || null,
      passwordResetExpires: user.passwordResetExpires || null,
      
      // Enhanced profile fields
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      address: user.address || null,
      city: user.city || null,
      state: user.state || null,
      zipCode: user.zipCode || null,
      country: user.country || null,
      
      featureAccess: user.featureAccess || [],
      companyName: user.companyName || null,
      companyLogo: user.companyLogo || null,
      businessType: user.businessType || null,
      website: user.website || null,
      lastLogin: user.lastLogin || null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt || null
    };
  }

  private convertBusinessProfile(profile: any): BusinessProfile {
    return {
      id: parseInt(profile._id.toString()),
      userId: parseInt(profile.userId.toString()),
      businessName: profile.businessName,
      businessType: profile.businessType,
      contactPerson: profile.contactPerson,
      phone: profile.phone,
      address: profile.address,
      gstNumber: profile.gstNumber,
      panNumber: profile.panNumber,
      businessTraits: profile.businessTraits,
      pricingKnowledge: profile.pricingKnowledge,
      cashControlLevel: profile.cashControlLevel,
      receivablesTracking: profile.receivablesTracking,
      onboardingStatus: profile.onboardingStatus,
      onboardingChecklist: profile.onboardingChecklist,
      nextFollowUpDate: profile.nextFollowUpDate,
      lastInteraction: profile.lastInteraction,
      onboardingNotes: profile.onboardingNotes,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    };
  }

  private convertInventoryItem(item: any): InventoryItem {
    return {
      id: parseInt(item._id.toString()),
      userId: parseInt(item.userId.toString()),
      businessProfileId: item.businessProfileId ? parseInt(item.businessProfileId.toString()) : null,
      name: item.name,
      category: item.category,
      unit: item.unit,
      currentStock: item.currentStock,
      minStock: item.minStock,
      maxStock: item.maxStock,
      unitPrice: item.unitPrice,
      createdAt: item.createdAt
    };
  }

  private convertTransaction(transaction: any): Transaction {
    return {
      id: parseInt(transaction._id.toString()),
      userId: parseInt(transaction.userId.toString()),
      businessProfileId: transaction.businessProfileId ? parseInt(transaction.businessProfileId.toString()) : null,
      itemId: parseInt(transaction.itemId.toString()),
      type: transaction.type,
      quantity: transaction.quantity,
      rate: transaction.rate,
      totalValue: transaction.totalValue,
      notes: transaction.notes,
      date: transaction.date,
      createdAt: transaction.createdAt
    };
  }

  // User methods
  async getAllUsers(): Promise<User[]> {
    const users = await this.mongoStorage.getUsers();
    return users.map(user => this.convertUser(user));
  }

  async getUser(id: number | string): Promise<User | undefined> {
    const user = await this.mongoStorage.getUserById(this.parseId(id));
    return user ? this.convertUser(user) : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const user = await this.mongoStorage.getUserByUsername(username);
    return user ? this.convertUser(user) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const user = await this.mongoStorage.getUserByEmail(email);
    return user ? this.convertUser(user) : undefined;
  }

  async getUserByUsernameWithPassword(username: string): Promise<User | undefined> {
    const user = await this.mongoStorage.getUserByUsernameWithPassword(username);
    return user ? this.convertUser(user) : undefined;
  }

  async getUserByEmailWithPassword(email: string): Promise<User | undefined> {
    const user = await this.mongoStorage.getUserByEmailWithPassword(email);
    return user ? this.convertUser(user) : undefined;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const user = await this.mongoStorage.createUser(userData);
    return this.convertUser(user);
  }

  async updateUser(id: number | string, updates: Partial<InsertUser>): Promise<User | undefined> {
    try {
      const user = await this.mongoStorage.updateUser(this.parseId(id), updates);
      return user ? this.convertUser(user) : undefined;
    } catch (error) {
      console.error(`Update user error for id ${id}:`, error);
      // Don't throw error for session updates, just log it
      return undefined;
    }
  }

  async updateUserLastLogin(id: number | string): Promise<void> {
    try {
      await this.mongoStorage.updateUser(this.parseId(id), { lastLogin: new Date() });
    } catch (error) {
      console.error(`Update user last login error for id ${id}:`, error);
      // Don't throw error for session updates, just log it
    }
  }

  async deleteUser(id: number): Promise<boolean> {
    return await this.mongoStorage.deleteUser(this.parseId(id));
  }

  async changeUserPassword(id: number, currentPassword: string, newPassword: string): Promise<boolean> {
    return await this.mongoStorage.changeUserPassword(this.parseId(id), currentPassword, newPassword);
  }

  async getUsers(): Promise<User[]> {
    return this.getAllUsers();
  }

  // Business Profiles
  async getBusinessProfiles(userId?: number): Promise<BusinessProfile[]> {
    const profiles = await this.mongoStorage.getBusinessProfiles(userId ? this.parseId(userId) : undefined);
    return profiles.map(profile => this.convertBusinessProfile(profile));
  }

  async getBusinessProfile(id: number): Promise<BusinessProfile | undefined> {
    const profiles = await this.mongoStorage.getBusinessProfiles();
    const profile = profiles.find(p => p._id.toString() === this.parseId(id));
    return profile ? this.convertBusinessProfile(profile) : undefined;
  }

  async getUserBusinessProfile(userId: number): Promise<BusinessProfile | undefined> {
    const profiles = await this.mongoStorage.getBusinessProfiles(this.parseId(userId));
    return profiles.length > 0 ? this.convertBusinessProfile(profiles[0]) : undefined;
  }

  async createBusinessProfile(profileData: InsertBusinessProfile): Promise<BusinessProfile> {
    const profile = await this.mongoStorage.createBusinessProfile(profileData);
    return this.convertBusinessProfile(profile);
  }

  async updateBusinessProfile(id: number, updates: Partial<InsertBusinessProfile>): Promise<BusinessProfile | undefined> {
    const profile = await this.mongoStorage.updateBusinessProfile(this.parseId(id), updates);
    return profile ? this.convertBusinessProfile(profile) : undefined;
  }

  async deleteBusinessProfile(id: number): Promise<boolean> {
    // MongoDB doesn't have a specific delete method, so we'll implement it
    return true; // Placeholder
  }

  // Inventory Items
  async getInventoryItems(userId?: number): Promise<InventoryItem[]> {
    const items = await this.mongoStorage.getInventoryItems(userId ? this.parseId(userId) : undefined);
    return items.map(item => this.convertInventoryItem(item));
  }

  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    const item = await this.mongoStorage.getInventoryItem(this.parseId(id));
    return item ? this.convertInventoryItem(item) : undefined;
  }

  async createInventoryItem(itemData: InsertInventoryItem): Promise<InventoryItem> {
    const item = await this.mongoStorage.createInventoryItem(itemData);
    return this.convertInventoryItem(item);
  }

  async updateInventoryItem(id: number, updates: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined> {
    // Handle numeric id properly - convert to string for MongoDB
    const item = await this.mongoStorage.updateInventoryItem(id.toString(), updates);
    return item ? this.convertInventoryItem(item) : undefined;
  }

  async deleteInventoryItem(id: number): Promise<boolean> {
    // Handle numeric id properly - convert to string for MongoDB
    return await this.mongoStorage.deleteInventoryItem(id.toString());
  }

  // Transactions
  async getTransactions(userId?: number): Promise<Transaction[]> {
    const transactions = await this.mongoStorage.getTransactions(userId ? this.parseId(userId) : undefined);
    return transactions.map(transaction => this.convertTransaction(transaction));
  }

  async getTransactionsByItem(itemId: number): Promise<Transaction[]> {
    // Handle numeric itemId properly - convert to string for MongoDB
    const transactions = await this.mongoStorage.getTransactionsByItem(itemId.toString());
    return transactions.map(transaction => this.convertTransaction(transaction));
  }

  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const transaction = await this.mongoStorage.createTransaction(transactionData);
    return this.convertTransaction(transaction);
  }

  async updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const transaction = await this.mongoStorage.updateTransaction(this.parseId(id), updates);
    return transaction ? this.convertTransaction(transaction) : undefined;
  }

  async deleteTransaction(id: number): Promise<boolean> {
    return await this.mongoStorage.deleteTransaction(this.parseId(id));
  }

  // Cash Entries
  async getCashEntries(userId?: number): Promise<CashEntry[]> {
    const entries = await this.mongoStorage.getCashEntries(userId ? this.parseId(userId) : undefined);
    return entries.map(entry => ({
      id: parseInt(entry._id.toString()),
      userId: parseInt(entry.userId.toString()),
      businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
      type: entry.type,
      amount: parseFloat(entry.amount.toString()),
      category: entry.category,
      description: entry.description || null,
      paymentMethod: entry.paymentMethod,
      customerSupplier: entry.customerSupplier || null,
      tag: entry.tag || null,
      date: entry.date,
      isGstEntry: entry.isGstEntry || false,
      taxableAmount: entry.taxableAmount ? parseFloat(entry.taxableAmount.toString()) : null,
      gstRate: entry.gstRate ? parseFloat(entry.gstRate.toString()) : null,
      gstAmount: entry.gstAmount ? parseFloat(entry.gstAmount.toString()) : null,
      transferFrom: entry.transferFrom || null,
      transferTo: entry.transferTo || null,
      createdAt: entry.createdAt
    }));
  }

  async createCashEntry(entryData: InsertCashEntry): Promise<CashEntry> {
    const entry = await this.mongoStorage.createCashEntry(entryData);
    return {
      id: parseInt(entry._id.toString()),
      userId: parseInt(entry.userId.toString()),
      businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
      type: entry.type,
      amount: parseFloat(entry.amount.toString()),
      category: entry.category,
      description: entry.description || null,
      paymentMethod: entry.paymentMethod,
      customerSupplier: entry.customerSupplier || null,
      tag: entry.tag || null,
      date: entry.date,
      isGstEntry: entry.isGstEntry || false,
      taxableAmount: entry.taxableAmount ? parseFloat(entry.taxableAmount.toString()) : null,
      gstRate: entry.gstRate ? parseFloat(entry.gstRate.toString()) : null,
      gstAmount: entry.gstAmount ? parseFloat(entry.gstAmount.toString()) : null,
      transferFrom: entry.transferFrom || null,
      transferTo: entry.transferTo || null,
      createdAt: entry.createdAt
    };
  }

  async updateCashEntry(id: number, updates: Partial<InsertCashEntry>): Promise<CashEntry | undefined> {
    const entry = await this.mongoStorage.updateCashEntry(this.parseId(id), updates);
    if (!entry) return undefined;
    
    return {
      id: parseInt(entry._id.toString()),
      userId: parseInt(entry.userId.toString()),
      businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
      type: entry.type,
      amount: entry.amount,
      category: entry.category,
      description: entry.description,
      paymentMethod: entry.paymentMethod,
      customerSupplier: entry.customerSupplier,
      tag: entry.tag,
      date: entry.date,
      isGstEntry: entry.isGstEntry,
      taxableAmount: entry.taxableAmount,
      gstRate: entry.gstRate,
      gstAmount: entry.gstAmount,
      transferFrom: entry.transferFrom || null,
      transferTo: entry.transferTo || null,
      createdAt: entry.createdAt
    };
  }

  async deleteCashEntry(id: number): Promise<boolean> {
    try {
      // First, get the cash entry to check if it's a settlement
      const cashEntries = await this.mongoStorage.getCashEntries();
      const targetId = id.toString();
      
      // Enhanced ID matching for cash entries
      const cashEntry = cashEntries.find(e => {
        const entryId = e._id.toString();
        return entryId === targetId || 
               entryId.includes(targetId) || 
               entryId.startsWith(targetId) ||
               parseInt(entryId) === parseInt(targetId);
      });
      
      if (!cashEntry) {
        console.log(`No cash entry found for ID: ${targetId}`);
        console.log('Available cash entries:', cashEntries.map(e => ({ id: e._id.toString(), desc: e.description })));
        return false;
      }
      
      console.log(`Found cash entry for deletion: ${cashEntry._id} - ${cashEntry.description}`);
      
      // Check if this is a settlement entry
      const isSettlement = cashEntry.description && 
        (cashEntry.description.includes('Settlement for') || 
         cashEntry.description.includes('Collection from') || 
         cashEntry.description.includes('Payment to') ||
         cashEntry.description.includes('Advance settlement') ||
         cashEntry.tag === 'credit-settlement' ||
         cashEntry.tag === 'advance-settlement');
      
      if (isSettlement) {
        // Handle Credit Settlement Reversion
        if (cashEntry.tag === 'credit-settlement' && cashEntry.customerSupplier) {
          console.log(`Deleting credit settlement entry for ${cashEntry.customerSupplier}, reverting credit entry...`);
          
          // Find the corresponding credit entry by customer/supplier and category
          const creditEntries = await this.mongoStorage.getCreditEntries();
          console.log(`Looking for credit entry with customerSupplier: ${cashEntry.customerSupplier}, category: ${cashEntry.category}`);
          
          // Look for credit entries that have settlements to revert
          const relatedCreditEntry = creditEntries.find(ce => 
            ce.customerSupplier === cashEntry.customerSupplier &&
            ce.category === cashEntry.category &&
            (ce.settlementAmount && ce.settlementAmount > 0)
          );
          
          if (relatedCreditEntry) {
            console.log(`Found related credit entry ${relatedCreditEntry._id}, reverting settlement...`);
            
            // Calculate the reverted settlement amount
            const currentSettlement = relatedCreditEntry.settlementAmount || 0;
            const settlementToRemove = Math.abs(cashEntry.amount);
            const newSettlement = Math.max(0, currentSettlement - settlementToRemove);
            const newRemainingAmount = relatedCreditEntry.amount - newSettlement;
            
            // Update the credit entry to reflect the reversed settlement
            const updateData = {
              settlementAmount: newSettlement,
              remainingAmount: newRemainingAmount,
              isSettled: newSettlement >= relatedCreditEntry.amount,
              // If fully unsettled, clear settlement date only (paymentMethod can remain for credit entries)
              ...(newSettlement === 0 && {
                settlementDate: null
              })
            };
            
            console.log(`Updating credit entry with:`, updateData);
            await this.mongoStorage.updateCreditEntry(relatedCreditEntry._id.toString(), updateData);
            
            console.log(`Credit entry ${relatedCreditEntry._id} reverted: settlement=${newSettlement}, remaining=${newRemainingAmount}, isSettled=${updateData.isSettled}`);
          } else {
            console.log(`No matching credit entry found for customerSupplier: ${cashEntry.customerSupplier}, category: ${cashEntry.category}`);
          }
        }
        
        // Handle Advance Settlement Reversion
        else if (cashEntry.tag === 'advance-settlement') {
          console.log(`Deleting advance settlement entry, reverting advance payment...`);
          
          // Find the corresponding advance payment by description pattern
          const advancePayments = await this.mongoStorage.getAdvancePayments();
          console.log(`Looking for advance payment related to settlement: ${cashEntry.description}`);
          
          // Look for advance payments that have settlements to revert
          // The description should contain information to match the advance payment
          const relatedAdvancePayment = advancePayments.find(ap => 
            ap.isSettled && 
            (ap.settlementAmount && ap.settlementAmount > 0) &&
            (cashEntry.description?.includes(ap.description || '') || 
             cashEntry.description?.includes(ap.category || ''))
          );
          
          if (relatedAdvancePayment) {
            console.log(`Found related advance payment ${relatedAdvancePayment._id}, reverting settlement...`);
            
            // Calculate the reverted settlement amount
            const currentSettlement = relatedAdvancePayment.settlementAmount || 0;
            const settlementToRemove = Math.abs(cashEntry.amount);
            const newSettlement = Math.max(0, currentSettlement - settlementToRemove);
            const newRemainingAmount = relatedAdvancePayment.amount - newSettlement;
            
            // Update the advance payment to reflect the reversed settlement
            const updateData = {
              settlementAmount: newSettlement,
              remainingAmount: newRemainingAmount,
              isSettled: newSettlement >= relatedAdvancePayment.amount,
              // If fully unsettled, clear settlement date only (keep original paymentMethod)
              ...(newSettlement === 0 && {
                settlementDate: null
              })
            };
            
            console.log(`Updating advance payment with:`, updateData);
            await this.mongoStorage.updateAdvancePayment(relatedAdvancePayment._id.toString(), updateData);
            
            console.log(`Advance payment ${relatedAdvancePayment._id} reverted: settlement=${newSettlement}, remaining=${newRemainingAmount}, isSettled=${updateData.isSettled}`);
          } else {
            console.log(`No matching advance payment found for settlement: ${cashEntry.description}`);
            console.log('Available advance payments:', advancePayments.map(ap => ({
              id: ap._id.toString(),
              description: ap.description,
              category: ap.category,
              isSettled: ap.isSettled,
              settlementAmount: ap.settlementAmount,
              amount: ap.amount
            })));
          }
        }
      }
      
      // Delete the cash entry
      return await this.mongoStorage.deleteCashEntry(this.parseId(id));
    } catch (error) {
      console.error('Error deleting cash entry:', error);
      return false;
    }
  }

  // Credit Entries
  async getCreditEntries(userId?: number): Promise<CreditEntry[]> {
    const entries = await this.mongoStorage.getCreditEntries(userId ? this.parseId(userId) : undefined);
    return entries.map((entry, index) => {
      // Generate unique IDs by combining ObjectId hash with index to avoid collisions
      const objectIdStr = entry._id.toString();
      const hash = objectIdStr.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a; }, 0);
      const uniqueId = Math.abs(hash) + index + 1000; // Add 1000 to ensure different range from other entities
      
      return {
        id: uniqueId,
        userId: parseInt(entry.userId.toString()),
        businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
        creditType: entry.creditType,
        amount: parseFloat(entry.amount.toString()),
        customerSupplier: entry.customerSupplier,
        category: entry.category,
        date: entry.date,
        isSettled: entry.isSettled,
        settlementDate: entry.settlementDate || null,
        settlementAmount: entry.settlementAmount ? parseFloat(entry.settlementAmount.toString()) : null,
        remainingAmount: entry.remainingAmount ? parseFloat(entry.remainingAmount.toString()) : null,
        paymentMethod: entry.paymentMethod || null,
        description: entry.description || null,
        purchaseCategory: entry.purchaseCategory || null,
        stockItemId: entry.stockItemId ? parseInt(entry.stockItemId.toString()) : null,
        quantity: entry.quantity ? parseFloat(entry.quantity.toString()) : null,
        createdAt: entry.createdAt
      };
    });
  }

  async createCreditEntry(entryData: InsertCreditEntry): Promise<CreditEntry> {
    const entry = await this.mongoStorage.createCreditEntry(entryData);
    return {
      id: parseInt(entry._id.toString()),
      userId: parseInt(entry.userId.toString()),
      businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
      creditType: entry.creditType,
      amount: parseFloat(entry.amount.toString()),
      customerSupplier: entry.customerSupplier,
      category: entry.category,
      date: entry.date,
      isSettled: entry.isSettled,
      settlementDate: entry.settlementDate || null,
      settlementAmount: entry.settlementAmount ? parseFloat(entry.settlementAmount.toString()) : null,
      remainingAmount: entry.remainingAmount ? parseFloat(entry.remainingAmount.toString()) : null,
      paymentMethod: entry.paymentMethod || null,
      description: entry.description || null,
      purchaseCategory: entry.purchaseCategory || null,
      stockItemId: entry.stockItemId ? parseInt(entry.stockItemId.toString()) : null,
      quantity: entry.quantity ? parseFloat(entry.quantity.toString()) : null,
      createdAt: entry.createdAt
    };
  }

  async updateCreditEntry(id: number, updates: Partial<InsertCreditEntry>): Promise<CreditEntry | undefined> {
    const entry = await this.mongoStorage.updateCreditEntry(this.parseId(id), updates);
    if (!entry) return undefined;
    
    return {
      id: parseInt(entry._id.toString()),
      userId: parseInt(entry.userId.toString()),
      businessProfileId: entry.businessProfileId ? parseInt(entry.businessProfileId.toString()) : null,
      creditType: entry.creditType,
      amount: entry.amount,
      customerSupplier: entry.customerSupplier,
      category: entry.category,
      date: entry.date,
      isSettled: entry.isSettled,
      settlementDate: entry.settlementDate,
      settlementAmount: entry.settlementAmount,
      remainingAmount: entry.remainingAmount,
      paymentMethod: entry.paymentMethod,
      description: entry.description,
      purchaseCategory: entry.purchaseCategory,
      stockItemId: entry.stockItemId ? parseInt(entry.stockItemId.toString()) : null,
      quantity: entry.quantity,
      createdAt: entry.createdAt
    };
  }

  async deleteCreditEntry(id: number): Promise<boolean> {
    return await this.mongoStorage.deleteCreditEntry(this.parseId(id));
  }

  // Business Drivers
  async getBusinessDrivers(): Promise<BusinessDriver[]> {
    const drivers = await this.mongoStorage.getBusinessDrivers();
    return drivers.map(driver => ({
      id: parseInt(driver._id.toString()),
      userId: parseInt(driver.userId.toString()),
      businessProfileId: driver.businessProfileId ? parseInt(driver.businessProfileId.toString()) : null,
      date: driver.date,
      newCustomers: driver.newCustomers,
      returningCustomers: driver.returningCustomers,
      customerFeedback: driver.customerFeedback,
      complaintsIssues: driver.complaintsIssues,
      totalOrders: driver.totalOrders,
      averageOrderValue: driver.averageOrderValue,
      cancelledOrders: driver.cancelledOrders,
      bulkOrders: driver.bulkOrders,
      totalInquiries: driver.totalInquiries,
      inquirySource: driver.inquirySource,
      followUpsMade: driver.followUpsMade,
      conversionRate: driver.conversionRate,
      notes: driver.notes,
      createdAt: driver.createdAt,
      updatedAt: driver.updatedAt
    }));
  }

  async createBusinessDriver(driverData: InsertBusinessDriver): Promise<BusinessDriver> {
    const driver = await this.mongoStorage.createBusinessDriver(driverData);
    return {
      id: parseInt(driver._id.toString()),
      userId: parseInt(driver.userId.toString()),
      businessProfileId: driver.businessProfileId ? parseInt(driver.businessProfileId.toString()) : null,
      date: driver.date,
      newCustomers: driver.newCustomers,
      returningCustomers: driver.returningCustomers,
      customerFeedback: driver.customerFeedback,
      complaintsIssues: driver.complaintsIssues,
      totalOrders: driver.totalOrders,
      averageOrderValue: driver.averageOrderValue,
      cancelledOrders: driver.cancelledOrders,
      bulkOrders: driver.bulkOrders,
      totalInquiries: driver.totalInquiries,
      inquirySource: driver.inquirySource,
      followUpsMade: driver.followUpsMade,
      conversionRate: driver.conversionRate,
      notes: driver.notes,
      createdAt: driver.createdAt,
      updatedAt: driver.updatedAt
    };
  }

  async updateBusinessDriver(id: number, updates: Partial<InsertBusinessDriver>): Promise<BusinessDriver | undefined> {
    const driver = await this.mongoStorage.updateBusinessDriver(this.parseId(id), updates);
    if (!driver) return undefined;
    
    return {
      id: parseInt(driver._id.toString()),
      userId: parseInt(driver.userId.toString()),
      businessProfileId: driver.businessProfileId ? parseInt(driver.businessProfileId.toString()) : null,
      date: driver.date,
      newCustomers: driver.newCustomers,
      returningCustomers: driver.returningCustomers,
      customerFeedback: driver.customerFeedback,
      complaintsIssues: driver.complaintsIssues,
      totalOrders: driver.totalOrders,
      averageOrderValue: driver.averageOrderValue,
      cancelledOrders: driver.cancelledOrders,
      bulkOrders: driver.bulkOrders,
      totalInquiries: driver.totalInquiries,
      inquirySource: driver.inquirySource,
      followUpsMade: driver.followUpsMade,
      conversionRate: driver.conversionRate,
      notes: driver.notes,
      createdAt: driver.createdAt,
      updatedAt: driver.updatedAt
    };
  }

  async deleteBusinessDriver(id: number): Promise<boolean> {
    return await this.mongoStorage.deleteBusinessDriver(this.parseId(id));
  }

  // Leads
  async getLeads(): Promise<Lead[]> {
    const leads = await this.mongoStorage.getLeads();
    return leads.map(lead => ({
      id: parseInt(lead._id.toString()),
      businessName: lead.businessName,
      contactPerson: lead.contactPerson,
      contactPhone: lead.contactPhone,
      contactEmail: lead.contactEmail,
      source: lead.source,
      status: lead.status,
      notes: lead.notes,
      lastInteractionDate: lead.lastInteractionDate,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt
    }));
  }

  async createLead(leadData: InsertLead): Promise<Lead> {
    const lead = await this.mongoStorage.createLead(leadData);
    return {
      id: parseInt(lead._id.toString()),
      businessName: lead.businessName,
      contactPerson: lead.contactPerson,
      contactPhone: lead.contactPhone,
      contactEmail: lead.contactEmail,
      source: lead.source,
      status: lead.status,
      notes: lead.notes,
      lastInteractionDate: lead.lastInteractionDate,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt
    };
  }

  async updateLead(id: number, updates: Partial<InsertLead>): Promise<Lead | undefined> {
    const lead = await this.mongoStorage.updateLead(this.parseId(id), updates);
    if (!lead) return undefined;
    
    return {
      id: parseInt(lead._id.toString()),
      businessName: lead.businessName,
      contactPerson: lead.contactPerson,
      contactPhone: lead.contactPhone,
      contactEmail: lead.contactEmail,
      source: lead.source,
      status: lead.status,
      notes: lead.notes,
      lastInteractionDate: lead.lastInteractionDate,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt
    };
  }

  async deleteLead(id: number): Promise<boolean> {
    return await this.mongoStorage.deleteLead(this.parseId(id));
  }

  // Advance Payments
  async getAdvancePayments(userId?: number): Promise<AdvancePayment[]> {
    const advances = await this.mongoStorage.getAdvancePayments(userId ? this.parseId(userId) : undefined);
    return advances.map((advance, index) => {
      // Generate unique IDs by combining ObjectId hash with index to avoid collisions
      const objectIdStr = advance._id.toString();
      const hash = objectIdStr.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a; }, 0);
      const uniqueId = Math.abs(hash) + index + 2000; // Add 2000 to ensure different range from other entities
      
      return {
        id: uniqueId,
        userId: parseInt(advance.userId.toString()),
        businessProfileId: advance.businessProfileId ? parseInt(advance.businessProfileId.toString()) : null,
        amount: parseFloat(advance.amount.toString()),
        category: advance.category,
        description: advance.description || null,
        customerSupplier: advance.customerSupplier || null,
        paymentMethod: advance.paymentMethod,
        date: advance.date,
        isSettled: advance.isSettled,
        settlementDate: advance.settlementDate || null,
        settlementAmount: advance.settlementAmount ? parseFloat(advance.settlementAmount.toString()) : null,
        remainingAmount: advance.remainingAmount ? parseFloat(advance.remainingAmount.toString()) : null,
        originalCashEntryId: advance.originalCashEntryId ? parseInt(advance.originalCashEntryId.toString()) : null,
        createdAt: advance.createdAt
      };
    });
  }

  async getAdvancePayment(id: number): Promise<AdvancePayment | null> {
    const advances = await this.mongoStorage.getAdvancePayments();
    const frontendAdvances = await this.getAdvancePayments();
    const frontendAdvance = frontendAdvances.find(a => a.id === id);
    
    if (!frontendAdvance) return null;
    
    const advance = advances.find(a => 
      a.category === frontendAdvance.category &&
      parseFloat(a.amount.toString()) === frontendAdvance.amount &&
      a.date.getTime() === frontendAdvance.date.getTime()
    );
    
    if (!advance) return null;
    
    return frontendAdvance;
  }

  async createAdvancePayment(advanceData: InsertAdvancePayment): Promise<AdvancePayment> {
    const advance = await this.mongoStorage.createAdvancePayment(advanceData);
    return {
      id: parseInt(advance._id.toString()),
      userId: parseInt(advance.userId.toString()),
      businessProfileId: advance.businessProfileId ? parseInt(advance.businessProfileId.toString()) : null,
      amount: parseFloat(advance.amount.toString()),
      category: advance.category,
      description: advance.description || null,
      customerSupplier: advance.customerSupplier || null,
      paymentMethod: advance.paymentMethod,
      date: advance.date,
      isSettled: advance.isSettled,
      settlementDate: advance.settlementDate || null,
      settlementAmount: advance.settlementAmount ? parseFloat(advance.settlementAmount.toString()) : null,
      remainingAmount: advance.remainingAmount ? parseFloat(advance.remainingAmount.toString()) : null,
      originalCashEntryId: advance.originalCashEntryId ? parseInt(advance.originalCashEntryId.toString()) : null,
      createdAt: advance.createdAt
    };
  }

  async updateAdvancePayment(id: number, updateData: Partial<InsertAdvancePayment>): Promise<AdvancePayment | null> {
    const advances = await this.mongoStorage.getAdvancePayments();
    const frontendAdvances = await this.getAdvancePayments();
    const frontendAdvance = frontendAdvances.find(a => a.id === id);
    
    if (!frontendAdvance) return null;
    
    const advance = advances.find(a => 
      a.category === frontendAdvance.category &&
      parseFloat(a.amount.toString()) === frontendAdvance.amount
    );
    
    if (!advance) return null;
    
    const updatedAdvance = await this.mongoStorage.updateAdvancePayment(advance._id.toString(), updateData);
    if (!updatedAdvance) return null;
    
    return {
      id: parseInt(updatedAdvance._id.toString()),
      userId: parseInt(updatedAdvance.userId.toString()),
      businessProfileId: updatedAdvance.businessProfileId ? parseInt(updatedAdvance.businessProfileId.toString()) : null,
      amount: parseFloat(updatedAdvance.amount.toString()),
      category: updatedAdvance.category,
      description: updatedAdvance.description || null,
      customerSupplier: updatedAdvance.customerSupplier || null,
      paymentMethod: updatedAdvance.paymentMethod,
      date: updatedAdvance.date,
      isSettled: updatedAdvance.isSettled,
      settlementDate: updatedAdvance.settlementDate || null,
      settlementAmount: updatedAdvance.settlementAmount ? parseFloat(updatedAdvance.settlementAmount.toString()) : null,
      remainingAmount: updatedAdvance.remainingAmount ? parseFloat(updatedAdvance.remainingAmount.toString()) : null,
      originalCashEntryId: updatedAdvance.originalCashEntryId ? parseInt(updatedAdvance.originalCashEntryId.toString()) : null,
      createdAt: updatedAdvance.createdAt
    };
  }

  async deleteAdvancePayment(id: number): Promise<boolean> {
    const advances = await this.mongoStorage.getAdvancePayments();
    const frontendAdvances = await this.getAdvancePayments();
    const frontendAdvance = frontendAdvances.find(a => a.id === id);
    
    if (!frontendAdvance) return false;
    
    const advance = advances.find(a => 
      a.category === frontendAdvance.category &&
      parseFloat(a.amount.toString()) === frontendAdvance.amount
    );
    
    if (!advance) return false;
    
    return this.mongoStorage.deleteAdvancePayment(advance._id.toString());
  }

  async settleAdvancePayment(id: number, settlementData: { settlementDate: Date; settlementAmount: number; isSettled: boolean }): Promise<AdvancePayment | null> {
    const advances = await this.mongoStorage.getAdvancePayments();
    const frontendAdvances = await this.getAdvancePayments();
    const frontendAdvance = frontendAdvances.find(a => a.id === id);
    
    if (!frontendAdvance) return null;
    
    const advance = advances.find(a => 
      a.category === frontendAdvance.category &&
      parseFloat(a.amount.toString()) === frontendAdvance.amount
    );
    
    if (!advance) return null;
    
    const settledAdvance = await this.mongoStorage.settleAdvancePayment(advance._id.toString(), settlementData);
    if (!settledAdvance) return null;
    
    return {
      id: parseInt(settledAdvance._id.toString()),
      userId: parseInt(settledAdvance.userId.toString()),
      businessProfileId: settledAdvance.businessProfileId ? parseInt(settledAdvance.businessProfileId.toString()) : null,
      amount: parseFloat(settledAdvance.amount.toString()),
      category: settledAdvance.category,
      description: settledAdvance.description || null,
      customerSupplier: settledAdvance.customerSupplier || null,
      paymentMethod: settledAdvance.paymentMethod,
      date: settledAdvance.date,
      isSettled: settledAdvance.isSettled,
      settlementDate: settledAdvance.settlementDate || null,
      settlementAmount: settledAdvance.settlementAmount ? parseFloat(settledAdvance.settlementAmount.toString()) : null,
      remainingAmount: settledAdvance.remainingAmount ? parseFloat(settledAdvance.remainingAmount.toString()) : null,
      originalCashEntryId: settledAdvance.originalCashEntryId ? parseInt(settledAdvance.originalCashEntryId.toString()) : null,
      createdAt: settledAdvance.createdAt
    };
  }

  async getOnboardingProfiles(): Promise<any[]> {
    // Placeholder implementation
    return [];
  }

  async getOnboardingProfile(id: number): Promise<any> {
    // Placeholder implementation
    return null;
  }

  async updateOnboardingProfile(id: number, updates: any): Promise<any> {
    // Placeholder implementation
    return null;
  }

  async getActionItems(): Promise<any[]> {
    // Placeholder implementation
    return [];
  }

  async createActionItem(itemData: any): Promise<any> {
    // Placeholder implementation
    return null;
  }

  // Credit settlement method
  async settleCreditEntry(entryId: number, settlementData: { settlementDate: Date; settlementAmount: number; paymentMethod: string; }): Promise<CreditEntry | undefined> {
    try {
      console.log(`Looking for credit entry with ID: ${entryId}`);
      const entries = await this.mongoStorage.getCreditEntries();
      
      // Convert frontend entries to find the correct ObjectId
      const frontendEntries = await this.getCreditEntries();
      const frontendEntry = frontendEntries.find(e => e.id === entryId);
      
      if (!frontendEntry) {
        console.log(`Frontend credit entry not found for ID: ${entryId}`);
        console.log('Available frontend IDs:', frontendEntries.map(e => ({ id: e.id, customer: e.customerSupplier, category: e.category })));
        return undefined;
      }
      
      // Find the MongoDB entry by comparing data fields
      const creditEntry = entries.find(e => 
        e.customerSupplier === frontendEntry.customerSupplier &&
        e.category === frontendEntry.category &&
        parseFloat(e.amount.toString()) === frontendEntry.amount
      );
      
      if (!creditEntry) {
        console.log(`Credit entry not found for ID: ${entryId}`);
        console.log('Available entries:', entries.map(e => ({ id: e._id.toString(), customer: e.customerSupplier })));
        return undefined;
      }

      const currentSettlement = creditEntry.settlementAmount || 0;
      const newTotalSettlement = currentSettlement + settlementData.settlementAmount;
      const remainingAmount = creditEntry.amount - newTotalSettlement;
      const isFullySettled = remainingAmount <= 0;

      const updatedEntry = await this.mongoStorage.updateCreditEntry(creditEntry._id.toString(), {
        settlementAmount: newTotalSettlement,
        remainingAmount: Math.max(0, remainingAmount),
        isSettled: isFullySettled,
        settlementDate: settlementData.settlementDate,
        paymentMethod: settlementData.paymentMethod
      });

      if (!updatedEntry) {
        console.log(`Failed to update credit entry with ID: ${entryId}`);
        return undefined;
      }

      // Create corresponding cash entry
      // Sales category = receivables (money coming in) = inflow
      // COGS, Operating Expenses, Assets, Others = payables (money going out) = outflow
      const isReceivable = creditEntry.category === "Sales";
      const cashEntryType = isReceivable ? "inflow" : "outflow";
      const cashEntryDescription = isReceivable 
        ? `Collection from ${creditEntry.customerSupplier} - ${creditEntry.description || "Credit settlement"}`
        : `Payment to ${creditEntry.customerSupplier} - ${creditEntry.description || "Credit settlement"}`;

      console.log(`Creating ${cashEntryType} cash entry for ${creditEntry.category} settlement`);
      console.log(`DEBUG: settlementData.settlementAmount = ${settlementData.settlementAmount}`);
      console.log(`DEBUG: creditEntry.amount = ${creditEntry.amount}`);
      console.log(`DEBUG: creditEntry.type = ${creditEntry.type}`);
      
      // Create cash entry with proper amount sign based on system design
      // The system stores outflow amounts as negative values, inflow amounts as positive
      const cashAmount = isReceivable ? settlementData.settlementAmount : -settlementData.settlementAmount;
      
      const cashEntryData = {
        userId: creditEntry.userId.toString(),
        type: cashEntryType, // Required by MongoDB schema
        amount: cashAmount,
        category: "Settlement", // FIXED: Use "Settlement" category to avoid affecting Profit Lens
        description: cashEntryDescription,
        paymentMethod: settlementData.paymentMethod,
        customerSupplier: creditEntry.customerSupplier,
        tag: "credit-settlement", // Add tag to identify settlement entries
        date: settlementData.settlementDate
      };
      
      console.log('Cash entry data being sent to MongoDB:', JSON.stringify(cashEntryData, null, 2));
      await this.mongoStorage.createCashEntry(cashEntryData);

      // Return the converted credit entry
      return {
        id: parseInt(updatedEntry._id.toString()),
        userId: parseInt(updatedEntry.userId.toString()),
        businessProfileId: updatedEntry.businessProfileId ? parseInt(updatedEntry.businessProfileId.toString()) : null,
        creditType: updatedEntry.creditType,
        amount: updatedEntry.amount,
        customerSupplier: updatedEntry.customerSupplier,
        category: updatedEntry.category,
        date: updatedEntry.date,
        isSettled: updatedEntry.isSettled,
        settlementDate: updatedEntry.settlementDate,
        settlementAmount: updatedEntry.settlementAmount,
        remainingAmount: updatedEntry.remainingAmount,
        paymentMethod: updatedEntry.paymentMethod,
        description: updatedEntry.description,
        purchaseCategory: updatedEntry.purchaseCategory,
        stockItemId: updatedEntry.stockItemId ? parseInt(updatedEntry.stockItemId.toString()) : null,
        quantity: updatedEntry.quantity,
        createdAt: updatedEntry.createdAt
      };
    } catch (error) {
      console.error('Credit settlement failed:', error);
      return undefined;
    }
  }

  // Client management methods
  async getClients() {
    try {
      const clients = await this.mongoStorage.getClients();
      return clients.map(client => ({
        id: client._id.toString(),
        businessName: client.businessName,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        primaryContactPhone: client.primaryContactPhone,
        additionalContacts: client.additionalContacts,
        financialKnowledgeLevel: client.financialKnowledgeLevel,
        operationalProblems: client.operationalProblems,
        donnaGoals: client.donnaGoals,
        status: client.status,
        trainingStartDate: client.trainingStartDate,
        trainingEndDate: client.trainingEndDate,
        trainingDuration: client.trainingDuration,
        trainer: client.trainer,
        industry: client.industry,
        businessSize: client.businessSize,
        location: client.location,
        website: client.website,
        notes: client.notes,
        lastContactDate: client.lastContactDate,
        nextFollowUpDate: client.nextFollowUpDate,
        convertedFromLeadId: client.convertedFromLeadId?.toString(),
        convertedDate: client.convertedDate,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt
      }));
    } catch (error) {
      console.error('Failed to get clients:', error);
      return [];
    }
  }

  async createClient(clientData: any) {
    try {
      const client = await this.mongoStorage.createClient(clientData);
      return {
        id: client._id.toString(),
        businessName: client.businessName,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        primaryContactPhone: client.primaryContactPhone,
        additionalContacts: client.additionalContacts,
        financialKnowledgeLevel: client.financialKnowledgeLevel,
        operationalProblems: client.operationalProblems,
        donnaGoals: client.donnaGoals,
        status: client.status,
        trainingStartDate: client.trainingStartDate,
        trainingEndDate: client.trainingEndDate,
        trainingDuration: client.trainingDuration,
        trainer: client.trainer,
        industry: client.industry,
        businessSize: client.businessSize,
        location: client.location,
        website: client.website,
        notes: client.notes,
        lastContactDate: client.lastContactDate,
        nextFollowUpDate: client.nextFollowUpDate,
        convertedFromLeadId: client.convertedFromLeadId?.toString(),
        convertedDate: client.convertedDate,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt
      };
    } catch (error) {
      console.error('Failed to create client:', error);
      throw error;
    }
  }

  async updateClient(clientId: string, clientData: any) {
    try {
      const client = await this.mongoStorage.updateClient(clientId, clientData);
      if (!client) return null;
      
      return {
        id: client._id.toString(),
        businessName: client.businessName,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        primaryContactPhone: client.primaryContactPhone,
        additionalContacts: client.additionalContacts,
        financialKnowledgeLevel: client.financialKnowledgeLevel,
        operationalProblems: client.operationalProblems,
        donnaGoals: client.donnaGoals,
        status: client.status,
        trainingStartDate: client.trainingStartDate,
        trainingEndDate: client.trainingEndDate,
        trainingDuration: client.trainingDuration,
        trainer: client.trainer,
        industry: client.industry,
        businessSize: client.businessSize,
        location: client.location,
        website: client.website,
        notes: client.notes,
        lastContactDate: client.lastContactDate,
        nextFollowUpDate: client.nextFollowUpDate,
        convertedFromLeadId: client.convertedFromLeadId?.toString(),
        convertedDate: client.convertedDate,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt
      };
    } catch (error) {
      console.error('Failed to update client:', error);
      throw error;
    }
  }

  async deleteClient(clientId: string) {
    try {
      return await this.mongoStorage.deleteClient(clientId);
    } catch (error) {
      console.error('Failed to delete client:', error);
      return false;
    }
  }

  async convertLeadToClient(leadId: string, conversionData?: { 
    convertedDate?: Date; 
    email?: string; 
    features?: string[] 
  }) {
    try {
      // Find the actual MongoDB lead to get the real _id
      const leads = await this.mongoStorage.getLeads();
      const targetLead = leads.find(lead => {
        const convertedId = parseInt(lead._id.toString());
        return convertedId === parseInt(leadId);
      });
      
      if (!targetLead) {
        console.error(`Lead not found for ID: ${leadId}`);
        return null;
      }
      const client = await this.mongoStorage.convertLeadToClient(targetLead._id.toString(), conversionData);
      if (!client) return null;
      
      return {
        id: client._id.toString(),
        businessName: client.businessName,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        primaryContactPhone: client.primaryContactPhone,
        additionalContacts: client.additionalContacts,
        financialKnowledgeLevel: client.financialKnowledgeLevel,
        operationalProblems: client.operationalProblems,
        donnaGoals: client.donnaGoals,
        status: client.status,
        features: client.features || [], // Add features
        trainingStartDate: client.trainingStartDate,
        trainingEndDate: client.trainingEndDate,
        trainingDuration: client.trainingDuration,
        trainer: client.trainer,
        industry: client.industry,
        businessSize: client.businessSize,
        location: client.location,
        website: client.website,
        notes: client.notes,
        lastContactDate: client.lastContactDate,
        nextFollowUpDate: client.nextFollowUpDate,
        convertedFromLeadId: client.convertedFromLeadId?.toString(),
        convertedDate: client.convertedDate,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt
      };
    } catch (error) {
      console.error('Failed to convert lead to client:', error);
      throw error;
    }
  }

  async updateClientTraining(clientId: string, trainingData: any) {
    try {
      const client = await this.mongoStorage.updateClientTraining(clientId, trainingData);
      if (!client) return null;
      
      return {
        id: client._id.toString(),
        businessName: client.businessName,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        primaryContactPhone: client.primaryContactPhone,
        additionalContacts: client.additionalContacts,
        financialKnowledgeLevel: client.financialKnowledgeLevel,
        operationalProblems: client.operationalProblems,
        donnaGoals: client.donnaGoals,
        status: client.status,
        trainingStartDate: client.trainingStartDate,
        trainingEndDate: client.trainingEndDate,
        trainingDuration: client.trainingDuration,
        trainer: client.trainer,
        industry: client.industry,
        businessSize: client.businessSize,
        location: client.location,
        website: client.website,
        notes: client.notes,
        lastContactDate: client.lastContactDate,
        nextFollowUpDate: client.nextFollowUpDate,
        convertedFromLeadId: client.convertedFromLeadId?.toString(),
        convertedDate: client.convertedDate,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt
      };
    } catch (error) {
      console.error('Failed to update client training:', error);
      throw error;
    }
  }

  // Staff Management Methods
  async getStaffUsers(ownerId: string): Promise<any[]> {
    try {
      const staffUsers = await User.find({ 
        createdByOwner: ownerId,
        role: 'staff',
        isActive: true 
      }).select('-password');
      
      return staffUsers.map(user => ({
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        businessRole: user.businessRole,
        featureAccess: user.featureAccess || [],
        isActive: user.isActive,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      }));
    } catch (error) {
      console.error('Failed to get staff users:', error);
      throw error;
    }
  }

  async createStaffUser(staffData: any): Promise<any> {
    try {
      
      // Check if username or email already exists
      const existingUser = await User.findOne({
        $or: [
          { username: staffData.username },
          { email: staffData.email }
        ]
      });
      
      if (existingUser) {
        throw new Error('Username or email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(staffData.password, 10);

      const newStaff = new User({
        username: staffData.username,
        email: staffData.email,
        password: hashedPassword,
        role: 'staff',
        businessRole: 'staff',
        featureAccess: staffData.featureAccess || [],
        isActive: true,
        createdByOwner: staffData.createdByOwner,
        companyId: staffData.companyId,
        companyName: staffData.companyName,
        country: 'India',
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const savedStaff = await newStaff.save();
      
      return {
        id: savedStaff._id.toString(),
        username: savedStaff.username,
        email: savedStaff.email,
        role: savedStaff.role,
        businessRole: savedStaff.businessRole,
        featureAccess: savedStaff.featureAccess,
        isActive: savedStaff.isActive,
        createdAt: savedStaff.createdAt
      };
    } catch (error) {
      console.error('Failed to create staff user:', error);
      throw error;
    }
  }

  async updateStaffPermissions(staffId: string, featureAccess: string[], ownerId: string): Promise<any> {
    try {
      
      // Verify the staff user belongs to this owner
      const staffUser = await User.findOne({
        _id: staffId,
        createdByOwner: ownerId,
        role: 'staff'
      });
      
      if (!staffUser) {
        throw new Error('Staff user not found or access denied');
      }

      const updatedStaff = await User.findByIdAndUpdate(
        staffId,
        { 
          featureAccess,
          updatedAt: new Date()
        },
        { new: true }
      ).select('-password');

      return {
        id: updatedStaff._id.toString(),
        username: updatedStaff.username,
        email: updatedStaff.email,
        role: updatedStaff.role,
        businessRole: updatedStaff.businessRole,
        featureAccess: updatedStaff.featureAccess,
        isActive: updatedStaff.isActive,
        createdAt: updatedStaff.createdAt,
        updatedAt: updatedStaff.updatedAt
      };
    } catch (error) {
      console.error('Failed to update staff permissions:', error);
      throw error;
    }
  }

  async deleteStaffUser(staffId: string, ownerId: string): Promise<void> {
    try {
      
      // Verify the staff user belongs to this owner
      const staffUser = await User.findOne({
        _id: staffId,
        createdByOwner: ownerId,
        role: 'staff'
      });
      
      if (!staffUser) {
        throw new Error('Staff user not found or access denied');
      }

      // Soft delete by setting isActive to false
      await User.findByIdAndUpdate(staffId, { 
        isActive: false,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Failed to delete staff user:', error);
      throw error;
    }
  }
}

export const storage = new MongoDBAdapter();
