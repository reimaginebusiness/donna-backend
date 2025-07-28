import mongoose from 'mongoose';

mongoose.connect(process.env.MongoDBURI || 'mongodb+srv://admin:pass@cluster0.tnkmf.mongodb.net/test?retryWrites=true&w=majority');

const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  role: String
});

const ClientSchema = new mongoose.Schema({
  businessName: String,
  primaryContactEmail: String
});

const LeadSchema = new mongoose.Schema({
  businessName: String,
  contactPerson: String
});

const CashEntrySchema = new mongoose.Schema({
  userId: String,
  description: String
});

const InventorySchema = new mongoose.Schema({
  userId: String,
  name: String
});

const TransactionSchema = new mongoose.Schema({
  userId: String,
  description: String
});

const CreditEntrySchema = new mongoose.Schema({
  userId: String,
  description: String
});

const User = mongoose.model('User', UserSchema);
const Client = mongoose.model('Client', ClientSchema);
const Lead = mongoose.model('Lead', LeadSchema);
const CashEntry = mongoose.model('CashEntry', CashEntrySchema);
const Inventory = mongoose.model('InventoryItem', InventorySchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);
const CreditEntry = mongoose.model('CreditEntry', CreditEntrySchema);

async function cleanupForLive() {
  try {
    console.log('🧹 Cleaning up system for live use...');
    
    // Keep only admin user (kharpurialfred@gmail.com)
    const adminUser = await User.findOne({ email: 'kharpurialfred@gmail.com' });
    if (!adminUser) {
      console.log('❌ Admin user not found!');
      return;
    }
    
    console.log('✅ Admin user found:', adminUser.username);
    
    // Delete all other users
    const deletedUsers = await User.deleteMany({ 
      email: { $ne: 'kharpurialfred@gmail.com' } 
    });
    console.log(`🗑️ Deleted ${deletedUsers.deletedCount} test users`);
    
    // Clear all leads
    const deletedLeads = await Lead.deleteMany({});
    console.log(`🗑️ Deleted ${deletedLeads.deletedCount} leads`);
    
    // Clear all clients
    const deletedClients = await Client.deleteMany({});
    console.log(`🗑️ Deleted ${deletedClients.deletedCount} clients`);
    
    // Clear all business data (cash entries, inventory, transactions, credit entries)
    const deletedCash = await CashEntry.deleteMany({});
    const deletedInventory = await Inventory.deleteMany({});
    const deletedTransactions = await Transaction.deleteMany({});
    const deletedCredit = await CreditEntry.deleteMany({});
    
    console.log(`🗑️ Deleted ${deletedCash.deletedCount} cash entries`);
    console.log(`🗑️ Deleted ${deletedInventory.deletedCount} inventory items`);
    console.log(`🗑️ Deleted ${deletedTransactions.deletedCount} transactions`);
    console.log(`🗑️ Deleted ${deletedCredit.deletedCount} credit entries`);
    
    // Verify cleanup
    const remainingUsers = await User.countDocuments();
    const remainingLeads = await Lead.countDocuments();
    const remainingClients = await Client.countDocuments();
    
    console.log('\n📊 Final Status:');
    console.log(`- Users: ${remainingUsers} (should be 1 - admin only)`);
    console.log(`- Leads: ${remainingLeads} (should be 0)`);
    console.log(`- Clients: ${remainingClients} (should be 0)`);
    
    if (remainingUsers === 1 && remainingLeads === 0 && remainingClients === 0) {
      console.log('\n✅ System successfully cleaned for live use!');
      console.log('🚀 Ready for real leads and clients');
    } else {
      console.log('\n⚠️ Cleanup may not be complete - please verify');
    }
    
    mongoose.disconnect();
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    mongoose.disconnect();
  }
}

cleanupForLive();