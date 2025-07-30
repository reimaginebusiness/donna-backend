import { Types } from 'mongoose';
import {
  User, BusinessProfile, InventoryItem, Transaction, CashEntry, CreditEntry, AdvancePayment, BusinessDriver, Lead,
  IUser, IBusinessProfile, IInventoryItem, ITransaction, ICashEntry, ICreditEntry, IAdvancePayment, IBusinessDriver, ILead, IClient
} from './mongodb-models';
import { connectMongoDB } from './mongodb-connection';
import bcrypt from 'bcrypt';

export class MongoDBStorage {
  constructor() {
    connectMongoDB();
  }

  // User Management
  async getUsers(): Promise<IUser[]> {
    return User.find({ isActive: true }).select('-password').sort({ createdAt: -1 });
  }

  async getUserById(id: string): Promise<IUser | null> {
    try {
      // Handle both ObjectId and legacy numeric IDs
      if (Types.ObjectId.isValid(id)) {
        return User.findById(id).select('-password');
      } else if (/^\d+$/.test(id)) {
        // Legacy numeric ID - try different lookup strategies
        let user = await User.findOne({ legacyId: parseInt(id) }).select('-password');
        if (!user) {
          // Fallback: search by username if it matches the numeric ID
          user = await User.findOne({ username: id }).select('-password');
        }
        return user;
      } else {
        console.error(`Invalid user ID format: ${id}`);
        return null;
      }
    } catch (error) {
      console.error(`MongoDB getUserById error for ID ${id}:`, error);
      return null;
    }
  }

  async getUserByUsername(username: string): Promise<IUser | null> {
    return User.findOne({ username, isActive: true });
  }

  async getUserByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email, isActive: true });
  }

  async getUserByUsernameWithPassword(username: string): Promise<IUser | null> {
    return User.findOne({ username, isActive: true }).select('+password');
  }

  async getUserByEmailWithPassword(email: string): Promise<IUser | null> {
    return User.findOne({ email, isActive: true }).select('+password');
  }

  async createUser(userData: {
    username: string;
    email: string;
    password: string;
    role?: string;
    companyName?: string;
    companyLogo?: string;
    featureAccess?: string[];
  }): Promise<IUser> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    // Use provided feature access or set default based on role
    let featureAccess: string[] = userData.featureAccess || [];
    
    // If no features provided, set defaults based on role
    if (featureAccess.length === 0) {
      switch (userData.role) {
        case 'admin':
          featureAccess = [
            'daily_entries', 'stock_tracker', 'cash_pulse', 'profit_lens',
            'business_drivers', 'agent_dashboard', 'ai_dashboards', 'generative_ai',
            'admin_panel', 'ai_testing'
          ];
          break;
        case 'business_user':
          featureAccess = [
            'daily_entries', 'stock_tracker', 'cash_pulse', 'profit_lens',
            'business_drivers', 'agent_dashboard'
          ];
          break;
        case 'viewer':
          featureAccess = ['cash_pulse', 'profit_lens', 'business_drivers'];
          break;
        default:
          featureAccess = [
            'daily_entries', 'stock_tracker', 'cash_pulse', 'profit_lens',
            'business_drivers', 'agent_dashboard'
          ];
      }
    }

    const user = new User({
      ...userData,
      password: hashedPassword,
      featureAccess
    });
    
    return user.save();
  }

  async updateUser(id: string, updates: Partial<IUser>): Promise<IUser | null> {
    try {
      let user;
      
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }
      
      // Handle both ObjectId and legacy numeric IDs
      if (Types.ObjectId.isValid(id)) {
        // Standard ObjectId update
        user = await User.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select('-password');
      } else if (/^\d+$/.test(id)) {
        // Legacy numeric ID - find by numeric field if it exists, or by string match
        user = await User.findOneAndUpdate(
          { $or: [{ legacyId: parseInt(id) }, { _id: id }] },
          updates,
          { new: true, runValidators: true }
        ).select('-password');
        
        if (!user) {
          // Fallback: try to find by username if it's a numeric username
          const userByUsername = await User.findOne({ username: id });
          if (userByUsername) {
            user = await User.findByIdAndUpdate(userByUsername._id, updates, { new: true, runValidators: true }).select('-password');
          }
        }
      } else {
        console.error(`Invalid ID format: ${id}`);
        return null;
      }
      
      return user;
    } catch (error) {
      console.error(`MongoDB updateUser error for ID ${id}:`, error);
      return null;
    }
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await User.findByIdAndUpdate(id, { isActive: false });
    return !!result;
  }

  async changeUserPassword(id: string, currentPassword: string, newPassword: string): Promise<boolean> {
    const user = await User.findById(id);
    if (!user) return false;

    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) return false;

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(id, { password: hashedNewPassword });
    return true;
  }

  async resetUserPassword(userId: string, newPassword: string): Promise<boolean> {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const result = await User.findByIdAndUpdate(
        userId, 
        { 
          password: hashedPassword,
          updatedAt: new Date()
        },
        { new: true }
      );
      return !!result;
    } catch (error) {
      console.error('Error resetting password:', error);
      return false;
    }
  }

  // Business Profiles
  async getBusinessProfiles(userId?: string): Promise<IBusinessProfile[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs - find by matching userId field
        const allProfiles = await BusinessProfile.find().sort({ createdAt: -1 });
        return allProfiles.filter(profile => {
          const profileUserId = profile.userId.toString();
          return profileUserId === userId || profileUserId.startsWith(userId) || parseInt(profileUserId) === parseInt(userId);
        });
      }
    }
    return BusinessProfile.find(filter).populate('userId', 'username email').sort({ createdAt: -1 });
  }

  async createBusinessProfile(profileData: any): Promise<IBusinessProfile> {
    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (typeof profileData.userId === 'number') {
      userIdValue = profileData.userId.toString();
    } else if (Types.ObjectId.isValid(profileData.userId)) {
      userIdValue = new Types.ObjectId(profileData.userId);
    } else {
      userIdValue = profileData.userId;
    }

    const profile = new BusinessProfile({
      ...profileData,
      userId: userIdValue
    });
    return profile.save();
  }

  async updateBusinessProfile(id: string, updates: Partial<IBusinessProfile>): Promise<IBusinessProfile | null> {
    return BusinessProfile.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  // Inventory Items
  async getInventoryItems(userId?: string): Promise<IInventoryItem[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs - find by matching userId field  
        const allItems = await InventoryItem.find().sort({ createdAt: -1 });
        return allItems.filter(item => {
          const itemUserId = item.userId.toString();
          return itemUserId === userId || itemUserId.startsWith(userId) || parseInt(itemUserId) === parseInt(userId);
        });
      }
    }
    return InventoryItem.find(filter).sort({ createdAt: -1 });
  }

  async getInventoryItem(id: string): Promise<IInventoryItem | null> {
    return InventoryItem.findById(id);
  }

  async createInventoryItem(itemData: any): Promise<IInventoryItem> {
    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (typeof itemData.userId === 'number') {
      userIdValue = itemData.userId.toString();
    } else if (Types.ObjectId.isValid(itemData.userId)) {
      userIdValue = new Types.ObjectId(itemData.userId);
    } else {
      userIdValue = itemData.userId;
    }

    const item = new InventoryItem({
      ...itemData,
      userId: userIdValue,
      businessProfileId: itemData.businessProfileId ? new Types.ObjectId(itemData.businessProfileId) : undefined,
      currentStock: parseFloat(itemData.currentStock || '0'),
      minStock: parseFloat(itemData.minStock || '0'),
      maxStock: parseFloat(itemData.maxStock || '0'),
      unitPrice: parseFloat(itemData.unitPrice || '0')
    });
    return item.save();
  }

  async updateInventoryItem(id: string, updates: any): Promise<IInventoryItem | null> {
    if (updates.currentStock) updates.currentStock = parseFloat(updates.currentStock);
    if (updates.minStock) updates.minStock = parseFloat(updates.minStock);
    if (updates.maxStock) updates.maxStock = parseFloat(updates.maxStock);
    if (updates.unitPrice) updates.unitPrice = parseFloat(updates.unitPrice);
    
    return InventoryItem.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteInventoryItem(id: string): Promise<boolean> {
    const result = await InventoryItem.findByIdAndDelete(id);
    return !!result;
  }

  // Transactions
  async getTransactions(userId?: string): Promise<ITransaction[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs - find by matching userId field
        const allTransactions = await Transaction.find()
          .populate('itemId', 'name category unit')
          .sort({ createdAt: -1 });
        return allTransactions.filter(transaction => {
          const transactionUserId = transaction.userId.toString();
          return transactionUserId === userId || transactionUserId.startsWith(userId) || parseInt(transactionUserId) === parseInt(userId);
        });
      }
    }
    return Transaction.find(filter)
      .populate('itemId', 'name category unit')
      .sort({ createdAt: -1 });
  }

  async getTransactionsByItem(itemId: string): Promise<ITransaction[]> {
    try {
      // Handle both ObjectId and legacy numeric IDs
      if (Types.ObjectId.isValid(itemId)) {
        return Transaction.find({ itemId: new Types.ObjectId(itemId) })
          .populate('itemId', 'name category unit')
          .sort({ createdAt: -1 });
      } else if (/^\d+$/.test(itemId)) {
        // For numeric IDs, search for transactions where itemId matches the number
        return Transaction.find({ itemId: parseInt(itemId) })
          .sort({ createdAt: -1 });
      } else {
        console.warn(`Invalid itemId format: ${itemId}`);
        return [];
      }
    } catch (error) {
      console.error(`Error getting transactions for item ${itemId}:`, error);
      return [];
    }
  }

  async createTransaction(transactionData: any): Promise<ITransaction> {
    // Calculate total value if rate and quantity provided
    let totalValue = transactionData.totalValue;
    if (transactionData.type === 'in' && transactionData.rate && transactionData.quantity) {
      totalValue = parseFloat(transactionData.rate) * parseFloat(transactionData.quantity);
    }

    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (typeof transactionData.userId === 'number') {
      userIdValue = transactionData.userId.toString();
    } else if (Types.ObjectId.isValid(transactionData.userId)) {
      userIdValue = new Types.ObjectId(transactionData.userId);
    } else {
      userIdValue = transactionData.userId;
    }

    const transaction = new Transaction({
      ...transactionData,
      userId: userIdValue,
      businessProfileId: transactionData.businessProfileId ? new Types.ObjectId(transactionData.businessProfileId) : undefined,
      itemId: transactionData.itemId, // Keep as-is, will be handled in stock update
      quantity: parseFloat(transactionData.quantity),
      rate: transactionData.rate ? parseFloat(transactionData.rate) : undefined,
      totalValue: totalValue ? parseFloat(totalValue.toString()) : undefined
    });

    const savedTransaction = await transaction.save();

    // Update inventory stock levels
    await this.updateInventoryStock(transactionData.itemId.toString(), transactionData.type, parseFloat(transactionData.quantity));

    return savedTransaction;
  }

  async updateTransaction(id: string, updates: any): Promise<ITransaction | null> {
    if (updates.quantity) updates.quantity = parseFloat(updates.quantity);
    if (updates.rate) updates.rate = parseFloat(updates.rate);
    if (updates.totalValue) updates.totalValue = parseFloat(updates.totalValue);

    return Transaction.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteTransaction(id: string): Promise<boolean> {
    const result = await Transaction.findByIdAndDelete(id);
    return !!result;
  }

  private async updateInventoryStock(itemId: string, type: 'in' | 'out', quantity: number): Promise<void> {
    try {
      let item;
      
      // Handle both ObjectId and legacy numeric IDs
      if (Types.ObjectId.isValid(itemId)) {
        item = await InventoryItem.findById(itemId);
      } else if (/^\d+$/.test(itemId)) {
        // For numeric IDs, try to find by searching all items and matching the converted ID
        const allItems = await InventoryItem.find();
        item = allItems.find(i => parseInt(i._id.toString()) === parseInt(itemId) || 
                                  i._id.toString() === itemId);
        
        if (!item) {
          console.warn(`Item with ID ${itemId} not found, skipping stock update`);
          return;
        }
      }
      
      if (item) {
        const currentStock = item.currentStock;
        const newStock = type === 'in' 
          ? currentStock + quantity 
          : Math.max(0, currentStock - quantity);

        await InventoryItem.findByIdAndUpdate(item._id, { currentStock: newStock });
        console.log(`Updated stock for item ${itemId}: ${currentStock} -> ${newStock}`);
      }
    } catch (error) {
      console.error(`Error updating inventory stock for item ${itemId}:`, error);
      // Don't throw - allow transaction creation to continue even if stock update fails
    }
  }

  // Cash Entries
  async getCashEntries(userId?: string): Promise<ICashEntry[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs - find by matching userId field
        const allEntries = await CashEntry.find().sort({ date: -1, createdAt: -1 });
        return allEntries.filter(entry => {
          const entryUserId = entry.userId.toString();
          return entryUserId === userId || entryUserId.startsWith(userId) || parseInt(entryUserId) === parseInt(userId);
        });
      }
    }
    return CashEntry.find(filter).sort({ date: -1, createdAt: -1 });
  }

  async createCashEntry(entryData: any): Promise<ICashEntry> {
    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (typeof entryData.userId === 'number') {
      userIdValue = entryData.userId.toString();
    } else if (Types.ObjectId.isValid(entryData.userId)) {
      userIdValue = new Types.ObjectId(entryData.userId);
    } else {
      userIdValue = entryData.userId;
    }

    const entry = new CashEntry({
      ...entryData,
      userId: userIdValue,
      businessProfileId: entryData.businessProfileId ? new Types.ObjectId(entryData.businessProfileId) : undefined,
      amount: parseFloat(entryData.amount),
      taxableAmount: entryData.taxableAmount ? parseFloat(entryData.taxableAmount) : undefined,
      gstRate: entryData.gstRate ? parseFloat(entryData.gstRate) : undefined,
      gstAmount: entryData.gstAmount ? parseFloat(entryData.gstAmount) : undefined,
      date: new Date(entryData.date)
    });
    return entry.save();
  }

  async updateCashEntry(id: string, updates: any): Promise<ICashEntry | null> {
    if (updates.amount) updates.amount = parseFloat(updates.amount);
    if (updates.taxableAmount) updates.taxableAmount = parseFloat(updates.taxableAmount);
    if (updates.gstRate) updates.gstRate = parseFloat(updates.gstRate);
    if (updates.gstAmount) updates.gstAmount = parseFloat(updates.gstAmount);
    if (updates.date) updates.date = new Date(updates.date);

    return CashEntry.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteCashEntry(id: string): Promise<boolean> {
    try {
      let result;
      
      // Handle both ObjectId and legacy numeric IDs
      if (Types.ObjectId.isValid(id)) {
        result = await CashEntry.findByIdAndDelete(id);
      } else if (/^\d+$/.test(id)) {
        // For numeric IDs, find by searching all entries and matching the converted ID
        console.log(`Looking for cash entry with numeric ID: ${id}`);
        const allEntries = await CashEntry.find();
        const entry = allEntries.find(e => 
          parseInt(e._id.toString()) === parseInt(id) || 
          e._id.toString().includes(id) ||
          e._id.toString().startsWith(id)
        );
        
        if (entry) {
          console.log(`Found cash entry ${entry._id} for deletion`);
          result = await CashEntry.findByIdAndDelete(entry._id);
        } else {
          console.log(`No cash entry found with numeric ID: ${id}`);
          return false;
        }
      } else {
        result = await CashEntry.findByIdAndDelete(id);
      }
      
      return !!result;
    } catch (error) {
      console.error('Error deleting cash entry:', error);
      return false;
    }
  }

  // Credit Entries
  async getCreditEntries(userId?: string): Promise<ICreditEntry[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs - find by matching userId field
        const allEntries = await CreditEntry.find().sort({ date: -1, createdAt: -1 });
        return allEntries.filter(entry => {
          const entryUserId = entry.userId.toString();
          return entryUserId === userId || entryUserId.startsWith(userId) || parseInt(entryUserId) === parseInt(userId);
        });
      }
    }
    return CreditEntry.find(filter).sort({ date: -1, createdAt: -1 });
  }

  async createCreditEntry(entryData: any): Promise<ICreditEntry> {
    // FIXED: Handle userId properly - convert ObjectId string to ObjectId for MongoDB validation
    let userIdValue;
    if (typeof entryData.userId === 'string' && Types.ObjectId.isValid(entryData.userId)) {
      userIdValue = new Types.ObjectId(entryData.userId);
    } else if (typeof entryData.userId === 'number') {
      userIdValue = entryData.userId.toString();
    } else {
      userIdValue = entryData.userId;
    }

    const entryPayload = {
      ...entryData,
      userId: userIdValue,
      businessProfileId: entryData.businessProfileId ? new Types.ObjectId(entryData.businessProfileId) : undefined,
      amount: parseFloat(entryData.amount),
      settlementAmount: entryData.settlementAmount ? parseFloat(entryData.settlementAmount) : 0,
      remainingAmount: entryData.remainingAmount ? parseFloat(entryData.remainingAmount) : parseFloat(entryData.amount),
      stockItemId: entryData.stockItemId ? new Types.ObjectId(entryData.stockItemId) : undefined,
      quantity: entryData.quantity ? parseFloat(entryData.quantity) : undefined,
      date: new Date(entryData.date),
      settlementDate: entryData.settlementDate ? new Date(entryData.settlementDate) : undefined
    };
    
    const entry = new CreditEntry(entryPayload);
    return entry.save();
  }

  async updateCreditEntry(id: string, updates: any): Promise<ICreditEntry | null> {
    if (updates.amount) updates.amount = parseFloat(updates.amount);
    if (updates.settlementAmount) updates.settlementAmount = parseFloat(updates.settlementAmount);
    if (updates.remainingAmount) updates.remainingAmount = parseFloat(updates.remainingAmount);
    if (updates.quantity) updates.quantity = parseFloat(updates.quantity);
    if (updates.date) updates.date = new Date(updates.date);
    if (updates.settlementDate) updates.settlementDate = new Date(updates.settlementDate);

    return CreditEntry.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteCreditEntry(id: string): Promise<boolean> {
    const result = await CreditEntry.findByIdAndDelete(id);
    return !!result;
  }

  // Business Drivers
  async getBusinessDrivers(): Promise<IBusinessDriver[]> {
    return BusinessDriver.find().sort({ date: -1, createdAt: -1 });
  }

  async createBusinessDriver(driverData: any): Promise<IBusinessDriver> {
    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (typeof driverData.userId === 'number') {
      userIdValue = driverData.userId.toString();
    } else if (Types.ObjectId.isValid(driverData.userId)) {
      userIdValue = new Types.ObjectId(driverData.userId);
    } else {
      userIdValue = driverData.userId;
    }

    const driver = new BusinessDriver({
      ...driverData,
      userId: userIdValue,
      businessProfileId: driverData.businessProfileId ? new Types.ObjectId(driverData.businessProfileId) : undefined,
      date: new Date(driverData.date),
      averageOrderValue: parseFloat(driverData.averageOrderValue || '0'),
      conversionRate: parseFloat(driverData.conversionRate || '0')
    });
    return driver.save();
  }

  async updateBusinessDriver(id: string, updates: any): Promise<IBusinessDriver | null> {
    if (updates.averageOrderValue) updates.averageOrderValue = parseFloat(updates.averageOrderValue);
    if (updates.conversionRate) updates.conversionRate = parseFloat(updates.conversionRate);
    if (updates.date) updates.date = new Date(updates.date);

    return BusinessDriver.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteBusinessDriver(id: string): Promise<boolean> {
    const result = await BusinessDriver.findByIdAndDelete(id);
    return !!result;
  }

  // Advance Payment Management
  async getAdvancePayments(userId?: string): Promise<IAdvancePayment[]> {
    let filter = {};
    if (userId) {
      if (Types.ObjectId.isValid(userId)) {
        filter = { userId: new Types.ObjectId(userId) };
      } else if (/^\d+$/.test(userId)) {
        // Handle legacy numeric user IDs
        const allAdvances = await AdvancePayment.find().sort({ date: -1, createdAt: -1 });
        return allAdvances.filter(advance => {
          const advanceUserId = advance.userId.toString();
          return advanceUserId === userId || advanceUserId.startsWith(userId) || parseInt(advanceUserId) === parseInt(userId);
        });
      }
    }
    return AdvancePayment.find(filter).sort({ date: -1, createdAt: -1 });
  }

  async getAdvancePayment(id: string): Promise<IAdvancePayment | null> {
    return AdvancePayment.findById(id);
  }

  async createAdvancePayment(advanceData: any): Promise<IAdvancePayment> {
    console.log("MongoDB createAdvancePayment - Input data:", advanceData);
    
    // Handle userId - store as string to maintain consistency with legacy numeric IDs
    let userIdValue;
    if (!advanceData.userId) {
      throw new Error('userId is required for advance payment creation');
    }
    
    if (typeof advanceData.userId === 'number') {
      userIdValue = advanceData.userId.toString();
    } else if (Types.ObjectId.isValid(advanceData.userId)) {
      userIdValue = new Types.ObjectId(advanceData.userId);
    } else {
      userIdValue = advanceData.userId;
    }

    console.log("MongoDB createAdvancePayment - Processed userId:", userIdValue);

    const advance = new AdvancePayment({
      ...advanceData,
      userId: userIdValue,
      businessProfileId: advanceData.businessProfileId ? new Types.ObjectId(advanceData.businessProfileId) : undefined,
      amount: parseFloat(advanceData.amount),
      settlementAmount: advanceData.settlementAmount ? parseFloat(advanceData.settlementAmount) : 0,
      remainingAmount: advanceData.remainingAmount ? parseFloat(advanceData.remainingAmount) : parseFloat(advanceData.amount),
      date: new Date(advanceData.date),
      settlementDate: advanceData.settlementDate ? new Date(advanceData.settlementDate) : undefined
    });
    
    console.log("MongoDB createAdvancePayment - Saving advance with userId:", advance.userId);
    return advance.save();
  }

  async updateAdvancePayment(id: string, updateData: any): Promise<IAdvancePayment | null> {
    const processedData = {
      ...updateData,
      amount: updateData.amount ? parseFloat(updateData.amount) : undefined,
      settlementAmount: updateData.settlementAmount ? parseFloat(updateData.settlementAmount) : undefined,
      remainingAmount: updateData.remainingAmount ? parseFloat(updateData.remainingAmount) : undefined,
      date: updateData.date ? new Date(updateData.date) : undefined,
      settlementDate: updateData.settlementDate ? new Date(updateData.settlementDate) : undefined
    };
    
    return AdvancePayment.findByIdAndUpdate(id, processedData, { new: true, runValidators: true });
  }

  async deleteAdvancePayment(id: string): Promise<boolean> {
    const result = await AdvancePayment.findByIdAndDelete(id);
    return !!result;
  }

  async settleAdvancePayment(id: string, settlementData: {
    settlementDate: Date;
    settlementAmount: number;
    isSettled: boolean;
  }): Promise<IAdvancePayment | null> {
    const advance = await AdvancePayment.findById(id);
    if (!advance) return null;

    const currentRemaining = advance.remainingAmount || advance.amount;
    const newRemainingAmount = currentRemaining - settlementData.settlementAmount;

    return AdvancePayment.findByIdAndUpdate(id, {
      settlementDate: settlementData.settlementDate,
      settlementAmount: (advance.settlementAmount || 0) + settlementData.settlementAmount,
      remainingAmount: Math.max(0, newRemainingAmount),
      isSettled: settlementData.isSettled || newRemainingAmount <= 0
    }, { new: true, runValidators: true });
  }

  // CRM - Leads
  async getLeads(): Promise<ILead[]> {
    return Lead.find().sort({ createdAt: -1 });
  }

  async createLead(leadData: any): Promise<ILead> {
    const lead = new Lead(leadData);
    return lead.save();
  }

  async updateLead(id: string, updates: any): Promise<ILead | null> {
    if (updates.lastInteractionDate) updates.lastInteractionDate = new Date(updates.lastInteractionDate);
    return Lead.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deleteLead(id: string): Promise<boolean> {
    const result = await Lead.findByIdAndDelete(id);
    return !!result;
  }

  // CRM - Clients  
  async getClients(): Promise<any[]> {
    try {
      const { Client } = await import('./mongodb-models');
      return Client.find().sort({ createdAt: -1 });
    } catch (error) {
      console.error('Failed to get clients:', error);
      return [];
    }
  }

  async createClient(clientData: any): Promise<any> {
    try {
      const { Client } = await import('./mongodb-models');
      const client = new Client(clientData);
      return client.save();
    } catch (error) {
      console.error('Failed to create client:', error);
      throw error;
    }
  }

  async updateClient(clientId: string, clientData: any): Promise<any> {
    try {
      const { Client } = await import('./mongodb-models');
      if (clientData.trainingStartDate) clientData.trainingStartDate = new Date(clientData.trainingStartDate);
      if (clientData.trainingEndDate) clientData.trainingEndDate = new Date(clientData.trainingEndDate);
      if (clientData.lastContactDate) clientData.lastContactDate = new Date(clientData.lastContactDate);
      if (clientData.nextFollowUpDate) clientData.nextFollowUpDate = new Date(clientData.nextFollowUpDate);
      
      return Client.findByIdAndUpdate(clientId, clientData, { new: true, runValidators: true });
    } catch (error) {
      console.error('Failed to update client:', error);
      throw error;
    }
  }

  async deleteClient(clientId: string): Promise<boolean> {
    try {
      const { Client } = await import('./mongodb-models');
      console.log('Attempting to delete client with ID:', clientId);
      
      const result = await Client.findByIdAndDelete(clientId);
      console.log('Delete result:', result);
      
      if (!result) {
        console.log('Client not found, trying with ObjectId conversion');
        // Try converting to ObjectId if direct delete failed
        const { Types } = await import('mongoose');
        if (Types.ObjectId.isValid(clientId)) {
          const objectIdResult = await Client.findByIdAndDelete(new Types.ObjectId(clientId));
          console.log('ObjectId delete result:', objectIdResult);
          return !!objectIdResult;
        }
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Failed to delete client:', error);
      return false;
    }
  }

  async convertLeadToClient(leadId: string, conversionData?: { 
    convertedDate?: Date; 
    email?: string; 
    features?: string[] 
  }): Promise<any> {
    try {
      const { Lead, Client } = await import('./mongodb-models');
      
      // Find the lead using the MongoDB ObjectId (leadId should be the actual _id)
      const lead = await Lead.findById(leadId);
      if (!lead) {
        throw new Error('Lead not found');
      }

      // Create client from lead data with enhanced conversion data
      const clientData = {
        businessName: lead.businessName,
        primaryContactName: lead.contactPerson,
        primaryContactEmail: conversionData?.email || lead.contactEmail || '',
        primaryContactPhone: lead.contactPhone,
        additionalContacts: [],
        financialKnowledgeLevel: 'Beginner', // Default value
        operationalProblems: [],
        donnaGoals: [],
        status: 'Not started', // Updated to match new enum
        features: conversionData?.features || [], // Add features
        businessSize: 'Small', // Default value
        notes: lead.notes || '',
        convertedFromLeadId: lead._id,
        convertedDate: conversionData?.convertedDate || new Date()
      };

      const client = new Client(clientData);
      const savedClient = await client.save();

      // Delete the original lead
      if (Types.ObjectId.isValid(leadId)) {
        await Lead.findByIdAndDelete(leadId);
      } else {
        await Lead.deleteOne({ 
          $or: [
            { legacyId: parseInt(leadId) },
            { id: parseInt(leadId) }
          ]
        });
      }

      return savedClient;
    } catch (error) {
      console.error('Failed to convert lead to client:', error);
      throw error;
    }
  }

  async updateClientTraining(clientId: string, trainingData: any): Promise<any> {
    try {
      const { Client } = await import('./mongodb-models');
      
      const updateData = {
        status: trainingData.status,
        trainingStartDate: trainingData.trainingStartDate ? new Date(trainingData.trainingStartDate) : undefined,
        trainingEndDate: trainingData.trainingEndDate ? new Date(trainingData.trainingEndDate) : undefined,
        trainingDuration: trainingData.trainingDuration,
        trainer: trainingData.trainer
      };

      return Client.findByIdAndUpdate(clientId, updateData, { new: true, runValidators: true });
    } catch (error) {
      console.error('Failed to update client training:', error);
      throw error;
    }
  }
}

export const mongoStorage = new MongoDBStorage();