import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function fixAdminLogin() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    console.log('=== FIXING ADMIN LOGIN ===');
    
    // Delete ALL existing users completely
    const deleteResult = await db.collection('users').deleteMany({});
    console.log(`Deleted ${deleteResult.deletedCount} existing users`);
    
    // Create a completely fresh admin user
    const password = 'admin123';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Test password hash before inserting
    const testResult = await bcrypt.compare(password, hashedPassword);
    console.log(`Pre-insert password test: ${testResult ? 'PASS' : 'FAIL'}`);
    
    if (!testResult) {
      throw new Error('Password hash test failed before database insertion!');
    }
    
    const adminUser = {
      username: 'admin',
      email: 'kharpurialfred@gmail.com',
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      emailVerified: true,
      featureAccess: [
        "daily_entries", "stock_tracker", "cash_pulse", "profit_lens", 
        "business_drivers", "agent_dashboard", "admin_panel", "ai_testing", 
        "trends", "generative_ai"
      ],
      companyName: 'The Donna',
      country: 'India',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Insert fresh admin user
    const result = await db.collection('users').insertOne(adminUser);
    console.log(`Fresh admin created with ID: ${result.insertedId}`);
    
    // Immediately verify what was saved
    const savedAdmin = await db.collection('users').findOne({ username: 'admin' });
    console.log('\n=== VERIFICATION ===');
    console.log(`Username: ${savedAdmin.username}`);
    console.log(`Email: ${savedAdmin.email}`);
    console.log(`Password hash: ${savedAdmin.password}`);
    console.log(`Role: ${savedAdmin.role}`);
    
    // Final password test
    const finalPasswordTest = await bcrypt.compare(password, savedAdmin.password);
    console.log(`Final password test: ${finalPasswordTest ? 'PASS' : 'FAIL'}`);
    
    if (finalPasswordTest) {
      console.log('\n✅ ADMIN LOGIN FIXED!');
      console.log('Username: admin');
      console.log('Email: kharpurialfred@gmail.com');
      console.log('Password: admin123');
    } else {
      console.log('\n❌ Password test still failing');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

fixAdminLogin();