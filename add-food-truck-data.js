import { MongoClient } from 'mongodb';

const mongoURI = process.env.MongoDBURI || 'mongodb+srv://kharpurialfred:Mamu1991@cluster0.0fy83.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0';
const adminUserId = '6887422cc9b675e64d8b4208';

async function addFoodTruckData() {
  const client = new MongoClient(mongoURI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('test');
    
    // Clear existing data
    await db.collection('inventoryitems').deleteMany({ userId: adminUserId });
    await db.collection('transactions').deleteMany({ userId: adminUserId });
    await db.collection('cashentries').deleteMany({ userId: adminUserId });
    await db.collection('creditentries').deleteMany({ userId: adminUserId });
    
    console.log('Cleared existing data');
    
    // Add inventory items
    const inventoryItems = [
      { name: "Burger Buns", category: "Food Items", unit: "pcs", unitCost: 5, reorderLevel: 50 },
      { name: "Chicken Patty", category: "Food Items", unit: "pcs", unitCost: 20, reorderLevel: 30 },
      { name: "Cheese Slices", category: "Food Items", unit: "pcs", unitCost: 8, reorderLevel: 25 },
      { name: "Cooking Oil (5L)", category: "Supplies", unit: "cans", unitCost: 600, reorderLevel: 1 },
      { name: "Veg Patties", category: "Food Items", unit: "pcs", unitCost: 15, reorderLevel: 20 }
    ];
    
    for (const item of inventoryItems) {
      const result = await db.collection('inventoryitems').insertOne({
        ...item,
        userId: adminUserId,
        businessProfileId: null,
        currentStock: 0,
        minStock: 0,
        maxStock: 0,
        unitPrice: 0,
        createdAt: new Date(),
        id: Math.floor(Math.random() * 100000)
      });
      console.log(`Added inventory item: ${item.name}`);
    }
    
    // Add stock purchase transactions (June 2025)
    const stockPurchases = [
      { itemId: "Burger Buns", type: "inbound", quantity: 300, unitCost: 5, totalCost: 1500, date: "2025-06-05", notes: "Stock purchase - June 5, 2025" },
      { itemId: "Chicken Patty", type: "inbound", quantity: 200, unitCost: 20, totalCost: 4000, date: "2025-06-07", notes: "Stock purchase - June 7, 2025" },
      { itemId: "Cheese Slices", type: "inbound", quantity: 150, unitCost: 8, totalCost: 1200, date: "2025-06-10", notes: "Stock purchase - June 10, 2025" },
      { itemId: "Cooking Oil (5L)", type: "inbound", quantity: 2, unitCost: 600, totalCost: 1200, date: "2025-06-12", notes: "Stock purchase - June 12, 2025" },
      { itemId: "Veg Patties", type: "inbound", quantity: 100, unitCost: 15, totalCost: 1500, date: "2025-06-15", notes: "Stock purchase - June 15, 2025" }
    ];
    
    for (const transaction of stockPurchases) {
      await db.collection('transactions').insertOne({
        ...transaction,
        userId: adminUserId,
        businessProfileId: null,
        createdAt: new Date(),
        id: Math.floor(Math.random() * 100000)
      });
      console.log(`Added stock purchase: ${transaction.itemId} - ${transaction.quantity} ${transaction.date}`);
    }
    
    // Add cash entries for stock purchases
    const stockPurchaseCashEntries = [
      { description: "Stock purchase - Burger Buns", amount: -1500, category: "COGS", paymentMethod: "Cash", date: "2025-06-05" },
      { description: "Stock purchase - Chicken Patty", amount: -4000, category: "COGS", paymentMethod: "Bank Transfer", date: "2025-06-07" },
      { description: "Stock purchase - Cooking Oil", amount: -1200, category: "COGS", paymentMethod: "Bank Transfer", date: "2025-06-12" },
      { description: "Stock purchase - Veg Patties", amount: -1500, category: "COGS", paymentMethod: "Cash", date: "2025-06-15" }
    ];
    
    // Add credit entry for Cheese Slices (purchased on credit)
    await db.collection('creditentries').insertOne({
      type: "bill",
      description: "Stock purchase - Cheese Slices",
      amount: 1200,
      category: "COGS",
      paymentMethod: "None",
      partyName: "Cheese Supplier",
      date: "2025-06-10",
      userId: adminUserId,
      businessProfileId: null,
      remainingAmount: 1200,
      settledAmount: 0,
      status: "pending",
      createdAt: new Date(),
      id: Math.floor(Math.random() * 100000)
    });
    console.log("Added credit entry for Cheese Slices purchase");
    
    // Add cash entries for stock purchases (paid ones)
    for (const entry of stockPurchaseCashEntries) {
      await db.collection('cashentries').insertOne({
        ...entry,
        userId: adminUserId,
        businessProfileId: null,
        createdAt: new Date(),
        id: Math.floor(Math.random() * 100000)
      });
      console.log(`Added cash entry: ${entry.description} - ₹${entry.amount}`);
    }
    
    // Add sales entries
    const salesEntries = [
      { description: "Daily Sales – Food Truck", amount: 3200, category: "Sales", paymentMethod: "Cash", date: "2025-06-06" },
      { description: "Online Delivery Partner - Swiggy", amount: 2000, category: "Sales", paymentMethod: "Bank Transfer", date: "2025-06-09" },
      { description: "Daily Sales – Food Truck", amount: 4000, category: "Sales", paymentMethod: "Cash", date: "2025-07-01" },
      { description: "Online Delivery Partner - Zomato", amount: 2500, category: "Sales", paymentMethod: "Bank Transfer", date: "2025-07-05" },
      { description: "Cleared Previous Credit Invoice", amount: 4500, category: "Sales", paymentMethod: "Bank Transfer", date: "2025-07-10" }
    ];
    
    for (const entry of salesEntries) {
      await db.collection('cashentries').insertOne({
        ...entry,
        userId: adminUserId,
        businessProfileId: null,
        createdAt: new Date(),
        id: Math.floor(Math.random() * 100000)
      });
      console.log(`Added sales entry: ${entry.description} - ₹${entry.amount}`);
    }
    
    // Add credit sales entry
    await db.collection('creditentries').insertOne({
      type: "collection",
      description: "Party Order (Pending Payment) - Corporate Event",
      amount: 4500,
      category: "Sales",
      paymentMethod: "None",
      partyName: "Corporate Client",
      date: "2025-06-13",
      userId: adminUserId,
      businessProfileId: null,
      remainingAmount: 0,
      settledAmount: 4500,
      status: "settled",
      settledDate: "2025-07-10",
      createdAt: new Date(),
      id: Math.floor(Math.random() * 100000)
    });
    console.log("Added credit sales entry for Corporate Event");
    
    // Add COGS outbound transactions (usage)
    const cogsTransactions = [
      { itemId: "Chicken Patty", type: "outbound", quantity: 50, unitCost: 20, totalCost: 1000, date: "2025-06-06", notes: "Used for daily sales" },
      { itemId: "Burger Buns", type: "outbound", quantity: 60, unitCost: 5, totalCost: 300, date: "2025-06-07", notes: "Used for daily sales" },
      { itemId: "Cheese Slices", type: "outbound", quantity: 40, unitCost: 8, totalCost: 320, date: "2025-06-08", notes: "Used for daily sales" },
      { itemId: "Chicken Patty", type: "outbound", quantity: 70, unitCost: 20, totalCost: 1400, date: "2025-07-01", notes: "Used for daily sales" },
      { itemId: "Veg Patties", type: "outbound", quantity: 30, unitCost: 15, totalCost: 450, date: "2025-07-03", notes: "Used for daily sales" },
      // Additional usage for July calculations
      { itemId: "Burger Buns", type: "outbound", quantity: 80, unitCost: 5, totalCost: 400, date: "2025-07-15", notes: "Used for July sales" },
      { itemId: "Cheese Slices", type: "outbound", quantity: 50, unitCost: 8, totalCost: 400, date: "2025-07-20", notes: "Used for July sales" },
      { itemId: "Cooking Oil (5L)", type: "outbound", quantity: 1, unitCost: 600, totalCost: 600, date: "2025-07-25", notes: "Used for cooking" }
    ];
    
    for (const transaction of cogsTransactions) {
      await db.collection('transactions').insertOne({
        ...transaction,
        userId: adminUserId,
        businessProfileId: null,
        createdAt: new Date(),
        id: Math.floor(Math.random() * 100000)
      });
      console.log(`Added COGS transaction: ${transaction.itemId} - ${transaction.quantity} used on ${transaction.date}`);
    }
    
    console.log('\nFood truck data added successfully!');
    console.log('Summary:');
    console.log('- 5 inventory items created');
    console.log('- 5 stock purchase transactions added');
    console.log('- 8 COGS usage transactions added');
    console.log('- 5 sales cash entries added');
    console.log('- 4 stock purchase cash entries added');
    console.log('- 2 credit entries added (1 purchase, 1 sales)');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

addFoodTruckData();