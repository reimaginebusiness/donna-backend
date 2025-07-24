import { storage as pgStorage } from './storage';
import { mongoStorage } from './mongodb-storage';
import { connectMongoDB } from './mongodb-connection';

interface MigrationStats {
  users: number;
  businessProfiles: number;
  inventoryItems: number;
  transactions: number;
  cashEntries: number;
  creditEntries: number;
  businessDrivers: number;
  leads: number;
}

export class DataMigration {
  private stats: MigrationStats = {
    users: 0,
    businessProfiles: 0,
    inventoryItems: 0,
    transactions: 0,
    cashEntries: 0,
    creditEntries: 0,
    businessDrivers: 0,
    leads: 0
  };

  private userIdMap = new Map<number, string>(); // PostgreSQL ID -> MongoDB ObjectId
  private businessProfileIdMap = new Map<number, string>();
  private inventoryItemIdMap = new Map<number, string>();

  async migrate(): Promise<MigrationStats> {
    console.log('🚀 Starting data migration from PostgreSQL to MongoDB...');
    
    try {
      await connectMongoDB();
      console.log('✅ MongoDB connection established');

      // Migrate in dependency order
      await this.migrateUsers();
      await this.migrateBusinessProfiles();
      await this.migrateInventoryItems();
      await this.migrateTransactions();
      await this.migrateCashEntries();
      await this.migrateCreditEntries();
      await this.migrateBusinessDrivers();
      await this.migrateLeads();

      console.log('🎉 Migration completed successfully!');
      console.log('📊 Migration Statistics:', this.stats);
      
      return this.stats;
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  private async migrateUsers(): Promise<void> {
    console.log('📦 Migrating users...');
    
    try {
      const users = await pgStorage.getUsers();
      
      for (const user of users) {
        try {
          // Skip if user already exists in MongoDB
          const existingUser = await mongoStorage.getUserByUsername(user.username);
          if (existingUser) {
            this.userIdMap.set(user.id, existingUser._id.toString());
            console.log(`  ⏭️  User ${user.username} already exists, skipping...`);
            continue;
          }

          const mongoUser = await mongoStorage.createUser({
            username: user.username,
            email: user.email,
            password: user.password, // Already hashed in PostgreSQL
            role: user.role,
            companyName: user.companyName || undefined,
            companyLogo: user.companyLogo || undefined
          });

          this.userIdMap.set(user.id, mongoUser._id.toString());
          this.stats.users++;
          console.log(`  ✅ Migrated user: ${user.username}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate user ${user.username}:`, error);
        }
      }
      
      console.log(`✅ Users migration completed: ${this.stats.users} users migrated`);
    } catch (error) {
      console.error('❌ Users migration failed:', error);
      throw error;
    }
  }

  private async migrateBusinessProfiles(): Promise<void> {
    console.log('📦 Migrating business profiles...');
    
    try {
      const profiles = await pgStorage.getBusinessProfiles();
      
      for (const profile of profiles) {
        try {
          const mongoUserId = this.userIdMap.get(profile.userId);
          if (!mongoUserId) {
            console.log(`  ⏭️  Skipping profile ${profile.businessName} - user not found`);
            continue;
          }

          const mongoProfile = await mongoStorage.createBusinessProfile({
            userId: mongoUserId,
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
            onboardingNotes: profile.onboardingNotes
          });

          this.businessProfileIdMap.set(profile.id, mongoProfile._id.toString());
          this.stats.businessProfiles++;
          console.log(`  ✅ Migrated business profile: ${profile.businessName}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate profile ${profile.businessName}:`, error);
        }
      }
      
      console.log(`✅ Business profiles migration completed: ${this.stats.businessProfiles} profiles migrated`);
    } catch (error) {
      console.error('❌ Business profiles migration failed:', error);
      throw error;
    }
  }

  private async migrateInventoryItems(): Promise<void> {
    console.log('📦 Migrating inventory items...');
    
    try {
      const items = await pgStorage.getInventoryItems();
      
      for (const item of items) {
        try {
          const mongoUserId = this.userIdMap.get(item.userId);
          if (!mongoUserId) {
            console.log(`  ⏭️  Skipping item ${item.name} - user not found`);
            continue;
          }

          const mongoBusinessProfileId = item.businessProfileId 
            ? this.businessProfileIdMap.get(item.businessProfileId)
            : undefined;

          const mongoItem = await mongoStorage.createInventoryItem({
            userId: mongoUserId,
            businessProfileId: mongoBusinessProfileId,
            name: item.name,
            category: item.category,
            unit: item.unit,
            currentStock: item.currentStock,
            minStock: item.minStock,
            maxStock: item.maxStock,
            unitPrice: item.unitPrice
          });

          this.inventoryItemIdMap.set(item.id, mongoItem._id.toString());
          this.stats.inventoryItems++;
          console.log(`  ✅ Migrated inventory item: ${item.name}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate item ${item.name}:`, error);
        }
      }
      
      console.log(`✅ Inventory items migration completed: ${this.stats.inventoryItems} items migrated`);
    } catch (error) {
      console.error('❌ Inventory items migration failed:', error);
      throw error;
    }
  }

  private async migrateTransactions(): Promise<void> {
    console.log('📦 Migrating transactions...');
    
    try {
      const transactions = await pgStorage.getTransactions();
      
      for (const transaction of transactions) {
        try {
          const mongoUserId = this.userIdMap.get(transaction.userId);
          const mongoItemId = this.inventoryItemIdMap.get(transaction.itemId);
          
          if (!mongoUserId || !mongoItemId) {
            console.log(`  ⏭️  Skipping transaction - user or item not found`);
            continue;
          }

          const mongoBusinessProfileId = transaction.businessProfileId 
            ? this.businessProfileIdMap.get(transaction.businessProfileId)
            : undefined;

          // Note: We skip automatic stock update during migration since we're preserving existing stock levels
          const mongoTransaction = await mongoStorage.createTransaction({
            userId: mongoUserId,
            businessProfileId: mongoBusinessProfileId,
            itemId: mongoItemId,
            type: transaction.type,
            quantity: transaction.quantity,
            rate: transaction.rate,
            totalValue: transaction.totalValue,
            notes: transaction.notes,
            date: transaction.date
          });

          this.stats.transactions++;
          console.log(`  ✅ Migrated transaction: ${transaction.type} - ${transaction.quantity} units`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate transaction:`, error);
        }
      }
      
      console.log(`✅ Transactions migration completed: ${this.stats.transactions} transactions migrated`);
    } catch (error) {
      console.error('❌ Transactions migration failed:', error);
      throw error;
    }
  }

  private async migrateCashEntries(): Promise<void> {
    console.log('📦 Migrating cash entries...');
    
    try {
      const entries = await pgStorage.getCashEntries();
      
      for (const entry of entries) {
        try {
          const mongoUserId = this.userIdMap.get(entry.userId);
          if (!mongoUserId) {
            console.log(`  ⏭️  Skipping cash entry - user not found`);
            continue;
          }

          const mongoBusinessProfileId = entry.businessProfileId 
            ? this.businessProfileIdMap.get(entry.businessProfileId)
            : undefined;

          await mongoStorage.createCashEntry({
            userId: mongoUserId,
            businessProfileId: mongoBusinessProfileId,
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
            gstAmount: entry.gstAmount
          });

          this.stats.cashEntries++;
          console.log(`  ✅ Migrated cash entry: ${entry.type} - ₹${entry.amount}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate cash entry:`, error);
        }
      }
      
      console.log(`✅ Cash entries migration completed: ${this.stats.cashEntries} entries migrated`);
    } catch (error) {
      console.error('❌ Cash entries migration failed:', error);
      throw error;
    }
  }

  private async migrateCreditEntries(): Promise<void> {
    console.log('📦 Migrating credit entries...');
    
    try {
      const entries = await pgStorage.getCreditEntries();
      
      for (const entry of entries) {
        try {
          const mongoUserId = this.userIdMap.get(entry.userId);
          if (!mongoUserId) {
            console.log(`  ⏭️  Skipping credit entry - user not found`);
            continue;
          }

          const mongoBusinessProfileId = entry.businessProfileId 
            ? this.businessProfileIdMap.get(entry.businessProfileId)
            : undefined;

          const mongoStockItemId = entry.stockItemId 
            ? this.inventoryItemIdMap.get(entry.stockItemId)
            : undefined;

          await mongoStorage.createCreditEntry({
            userId: mongoUserId,
            businessProfileId: mongoBusinessProfileId,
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
            stockItemId: mongoStockItemId,
            quantity: entry.quantity
          });

          this.stats.creditEntries++;
          console.log(`  ✅ Migrated credit entry: ${entry.creditType} - ₹${entry.amount}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate credit entry:`, error);
        }
      }
      
      console.log(`✅ Credit entries migration completed: ${this.stats.creditEntries} entries migrated`);
    } catch (error) {
      console.error('❌ Credit entries migration failed:', error);
      throw error;
    }
  }

  private async migrateBusinessDrivers(): Promise<void> {
    console.log('📦 Migrating business drivers...');
    
    try {
      const drivers = await pgStorage.getBusinessDrivers();
      
      for (const driver of drivers) {
        try {
          const mongoUserId = this.userIdMap.get(driver.userId);
          if (!mongoUserId) {
            console.log(`  ⏭️  Skipping business driver - user not found`);
            continue;
          }

          const mongoBusinessProfileId = driver.businessProfileId 
            ? this.businessProfileIdMap.get(driver.businessProfileId)
            : undefined;

          await mongoStorage.createBusinessDriver({
            userId: mongoUserId,
            businessProfileId: mongoBusinessProfileId,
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
            notes: driver.notes
          });

          this.stats.businessDrivers++;
          console.log(`  ✅ Migrated business driver entry`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate business driver:`, error);
        }
      }
      
      console.log(`✅ Business drivers migration completed: ${this.stats.businessDrivers} entries migrated`);
    } catch (error) {
      console.error('❌ Business drivers migration failed:', error);
      throw error;
    }
  }

  private async migrateLeads(): Promise<void> {
    console.log('📦 Migrating leads...');
    
    try {
      const leads = await pgStorage.getLeads();
      
      for (const lead of leads) {
        try {
          await mongoStorage.createLead({
            businessName: lead.businessName,
            contactPerson: lead.contactPerson,
            contactPhone: lead.contactPhone,
            contactEmail: lead.contactEmail,
            source: lead.source,
            status: lead.status,
            notes: lead.notes,
            lastInteractionDate: lead.lastInteractionDate
          });

          this.stats.leads++;
          console.log(`  ✅ Migrated lead: ${lead.businessName}`);
        } catch (error) {
          console.error(`  ❌ Failed to migrate lead ${lead.businessName}:`, error);
        }
      }
      
      console.log(`✅ Leads migration completed: ${this.stats.leads} leads migrated`);
    } catch (error) {
      console.error('❌ Leads migration failed:', error);
      throw error;
    }
  }

  async validateMigration(): Promise<boolean> {
    console.log('🔍 Validating migration...');
    
    try {
      const pgUsers = await pgStorage.getUsers();
      const mongoUsers = await mongoStorage.getUsers();
      
      const pgItems = await pgStorage.getInventoryItems();
      const mongoItems = await mongoStorage.getInventoryItems();
      
      const pgTransactions = await pgStorage.getTransactions();
      const mongoTransactions = await mongoStorage.getTransactions();

      console.log(`📊 Validation Results:`);
      console.log(`  Users: PostgreSQL: ${pgUsers.length}, MongoDB: ${mongoUsers.length}`);
      console.log(`  Inventory: PostgreSQL: ${pgItems.length}, MongoDB: ${mongoItems.length}`);
      console.log(`  Transactions: PostgreSQL: ${pgTransactions.length}, MongoDB: ${mongoTransactions.length}`);

      const isValid = mongoUsers.length >= pgUsers.length && 
                     mongoItems.length >= pgItems.length && 
                     mongoTransactions.length >= pgTransactions.length;

      if (isValid) {
        console.log('✅ Migration validation passed!');
      } else {
        console.log('❌ Migration validation failed - data counts don\'t match');
      }

      return isValid;
    } catch (error) {
      console.error('❌ Migration validation failed:', error);
      return false;
    }
  }
}

// Export for use in migration script
export const dataMigration = new DataMigration();