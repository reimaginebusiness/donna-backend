import { MongoClient } from 'mongodb';

const mongoURI = process.env.MongoDBURI || 'mongodb+srv://kharpurialfred:Mamu1991@cluster0.0fy83.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0';
const adminUserId = '6887422cc9b675e64d8b4208';

async function debugCashEntries() {
  const client = new MongoClient(mongoURI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('test');
    
    // Get all cash entries
    const cashEntries = await db.collection('cashentries').find({ userId: adminUserId }).toArray();
    
    console.log('\n=== CASH ENTRIES BREAKDOWN ===');
    console.log(`Total entries: ${cashEntries.length}\n`);
    
    let totalInflow = 0;
    let totalOutflow = 0;
    let cogsCost = 0;
    
    console.log('SALES (Positive amounts):');
    cashEntries.filter(e => e.amount > 0).forEach(entry => {
      totalInflow += entry.amount;
      console.log(`  ${entry.description}: ₹${entry.amount} (${entry.category}) - ${entry.paymentMethod}`);
    });
    
    console.log('\nEXPENSES (Negative amounts):');
    cashEntries.filter(e => e.amount < 0).forEach(entry => {
      totalOutflow += Math.abs(entry.amount);
      if (entry.category === 'COGS') {
        cogsCost += Math.abs(entry.amount);
      }
      console.log(`  ${entry.description}: ₹${Math.abs(entry.amount)} (${entry.category}) - ${entry.paymentMethod}`);
    });
    
    console.log('\n=== FINANCIAL SUMMARY ===');
    console.log(`Total Sales (Inflow): ₹${totalInflow}`);
    console.log(`Total Expenses (Outflow): ₹${totalOutflow}`);
    console.log(`COGS (Cost of Goods Sold): ₹${cogsCost}`);
    console.log(`Net Cash Flow: ₹${totalInflow - totalOutflow}`);
    
    // Check credit entries
    const creditEntries = await db.collection('creditentries').find({ userId: adminUserId }).toArray();
    console.log('\n=== CREDIT ENTRIES ===');
    creditEntries.forEach(entry => {
      console.log(`${entry.description}: ₹${entry.amount} (${entry.category}) - Settled: ${entry.isSettled}`);
    });
    
    // Check inventory and transactions for opening/closing stock
    const inventory = await db.collection('inventoryitems').find({ userId: adminUserId }).toArray();
    const transactions = await db.collection('transactions').find({ userId: adminUserId }).toArray();
    
    console.log('\n=== STOCK ANALYSIS ===');
    console.log('Current Stock Levels:');
    inventory.forEach(item => {
      const value = item.currentStock * item.unitPrice;
      console.log(`${item.name}: ${item.currentStock} ${item.unit} × ₹${item.unitPrice} = ₹${value}`);
    });
    
    console.log('\nStock Transactions:');
    transactions.forEach(txn => {
      console.log(`${txn.itemId}: ${txn.type} ${txn.quantity} @ ₹${txn.totalCost} (${new Date(txn.date).toDateString()})`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

debugCashEntries();