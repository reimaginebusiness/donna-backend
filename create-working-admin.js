import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function createWorkingAdmin() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // First, let's see what users exist
    const allUsers = await db.collection('users').find({}).toArray();
    console.log('\n=== ALL USERS IN DATABASE ===');
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. Username: ${user.username}, Email: ${user.email}, Role: ${user.role}`);
      console.log(`   Password: ${user.password ? user.password.substring(0, 20) + '...' : 'No password'}`);
      console.log(`   Active: ${user.isActive}`);
    });
    
    // Delete ALL users to start fresh
    const deleteResult = await db.collection('users').deleteMany({});
    console.log(`\nDeleted ${deleteResult.deletedCount} users`);
    
    // Create a working admin with a simple approach
    const password = 'admin123';
    
    // Create admin user directly using the exact same method as registration
    const adminUser = {
      username: 'admin',
      email: 'kharpurialfred@gmail.com',
      password: await bcrypt.hash(password, 10),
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
    
    // Test the password hash immediately
    const hashTest = await bcrypt.compare(password, adminUser.password);
    console.log(`\nPassword hash test: ${hashTest ? 'PASS' : 'FAIL'}`);
    console.log(`Generated hash: ${adminUser.password}`);
    
    if (!hashTest) {
      throw new Error('Password hash verification failed before saving to database!');
    }
    
    // Insert the admin user
    const result = await db.collection('users').insertOne(adminUser);
    console.log(`\nAdmin user created with ID: ${result.insertedId}`);
    
    // Immediately verify it was saved correctly
    const savedAdmin = await db.collection('users').findOne({ username: 'admin' });
    if (savedAdmin) {
      console.log('\n=== SAVED ADMIN VERIFICATION ===');
      console.log(`Username: ${savedAdmin.username}`);
      console.log(`Email: ${savedAdmin.email}`);
      console.log(`Role: ${savedAdmin.role}`);
      console.log(`Password hash: ${savedAdmin.password}`);
      
      // Test password again after saving
      const finalTest = await bcrypt.compare(password, savedAdmin.password);
      console.log(`Final password test: ${finalTest ? 'PASS' : 'FAIL'}`);
      
      if (finalTest) {
        console.log('\n✅ ADMIN USER READY FOR LOGIN!');
        console.log('Username: admin');
        console.log('Email: kharpurialfred@gmail.com');
        console.log('Password: admin123');
      } else {
        console.log('\n❌ Password verification failed after database save');
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

createWorkingAdmin();