import { MongoClient } from 'mongodb';

const mongoURI = process.env.MongoDBURI || 'mongodb+srv://kharpurialfred:Mamu1991@cluster0.0fy83.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0';
const adminUserId = '6887422cc9b675e64d8b4208';

async function fixStockCalculations() {
  const client = new MongoClient(mongoURI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('test');
    
    // Get all inventory items and transactions
    const inventoryItems = await db.collection('inventoryitems').find({ userId: adminUserId }).toArray();
    const transactions = await db.collection('transactions').find({ userId: adminUserId }).toArray();
    
    console.log(`Found ${inventoryItems.length} inventory items and ${transactions.length} transactions`);
    
    // Calculate current stock for each item based on transactions
    for (const item of inventoryItems) {
      // Get all transactions for this item
      const itemTransactions = transactions.filter(t => t.itemId === item.name);
      
      let currentStock = 0;
      let totalInboundCost = 0;
      let totalInboundQty = 0;
      
      // Calculate current stock from transactions
      for (const transaction of itemTransactions) {
        if (transaction.type === 'inbound') {
          currentStock += transaction.quantity;
          totalInboundCost += transaction.totalCost;
          totalInboundQty += transaction.quantity;
        } else if (transaction.type === 'outbound') {
          currentStock -= transaction.quantity;
        }
      }
      
      // Calculate weighted average unit price
      const averageUnitPrice = totalInboundQty > 0 ? totalInboundCost / totalInboundQty : item.unitCost || 0;
      
      // Update the inventory item with calculated values
      await db.collection('inventoryitems').updateOne(
        { _id: item._id },
        {
          $set: {
            currentStock: currentStock,
            unitPrice: averageUnitPrice,
            minStock: item.reorderLevel || 10,
            maxStock: (item.reorderLevel || 10) * 5 // Set max stock to 5x reorder level
          }
        }
      );
      
      console.log(`Updated ${item.name}: Stock=${currentStock}, Unit Price=₹${averageUnitPrice.toFixed(2)}`);
    }
    
    console.log('\nStock calculations updated successfully!');
    
    // Display final inventory summary
    const updatedItems = await db.collection('inventoryitems').find({ userId: adminUserId }).toArray();
    let totalValue = 0;
    
    console.log('\nInventory Summary:');
    console.log('==================');
    for (const item of updatedItems) {
      const itemValue = item.currentStock * item.unitPrice;
      totalValue += itemValue;
      console.log(`${item.name}: ${item.currentStock} ${item.unit} × ₹${item.unitPrice.toFixed(2)} = ₹${itemValue.toFixed(2)}`);
    }
    console.log('==================');
    console.log(`Total Inventory Value: ₹${totalValue.toFixed(2)}`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

fixStockCalculations();