import { MongoClient } from 'mongodb';

const mongoURI = process.env.MongoDBURI || 'mongodb+srv://kharpurialfred:Mamu1991@cluster0.0fy83.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0';
const adminUserId = '6887422cc9b675e64d8b4208';

async function cleanupDuplicates() {
  const client = new MongoClient(mongoURI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('test');
    
    // Remove old inventory items with 0 stock (keep the ones with proper stock)
    const result = await db.collection('inventoryitems').deleteMany({
      userId: adminUserId,
      currentStock: 0,
      unitPrice: 0
    });
    
    console.log(`Removed ${result.deletedCount} duplicate inventory items with 0 stock`);
    
    // Check remaining inventory
    const remainingItems = await db.collection('inventoryitems').find({ userId: adminUserId }).toArray();
    console.log(`\nRemaining inventory items: ${remainingItems.length}`);
    
    let totalValue = 0;
    for (const item of remainingItems) {
      const itemValue = item.currentStock * item.unitPrice;
      totalValue += itemValue;
      console.log(`${item.name}: ${item.currentStock} ${item.unit} × ₹${item.unitPrice} = ₹${itemValue}`);
    }
    console.log(`Total Inventory Value: ₹${totalValue}`);
    
    // Check cash entries
    const cashEntries = await db.collection('cashentries').find({ userId: adminUserId }).toArray();
    const totalSales = cashEntries.filter(e => e.amount > 0).reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = cashEntries.filter(e => e.amount < 0).reduce((sum, e) => sum + Math.abs(e.amount), 0);
    const netCashFlow = totalSales - totalExpenses;
    
    console.log(`\nCash Flow Summary:`);
    console.log(`Total Sales: ₹${totalSales}`);
    console.log(`Total Expenses: ₹${totalExpenses}`);
    console.log(`Net Cash Flow: ₹${netCashFlow}`);
    
    // Check credit entries
    const creditEntries = await db.collection('creditentries').find({ userId: adminUserId }).toArray();
    console.log(`\nCredit Entries: ${creditEntries.length}`);
    for (const entry of creditEntries) {
      console.log(`${entry.description}: ₹${entry.amount} (${entry.category})`);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

cleanupDuplicates();