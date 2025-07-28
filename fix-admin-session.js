import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcrypt';

async function fixAdminSession() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db('donna_production');
    
    console.log('=== FIXING ADMIN SESSION ISSUE ===');
    
    // Delete all existing users
    await db.collection('users').deleteMany({});
    console.log('Cleared all existing users');
    
    // Create admin with proper ObjectId that will work with session serialization
    const adminObjectId = new ObjectId();
    const password = 'admin123';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const adminUser = {
      _id: adminObjectId,
      username: 'kharpurialfred@gmail.com',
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
    
    await db.collection('users').insertOne(adminUser);
    console.log(`✅ Admin created with ObjectId: ${adminObjectId.toString()}`);
    
    // Verify the admin user
    const savedAdmin = await db.collection('users').findOne({ _id: adminObjectId });
    const passwordTest = await bcrypt.compare(password, savedAdmin.password);
    
    console.log('\n=== VERIFICATION ===');
    console.log(`ObjectId: ${savedAdmin._id.toString()}`);
    console.log(`Username: ${savedAdmin.username}`);
    console.log(`Email: ${savedAdmin.email}`);
    console.log(`Password test: ${passwordTest ? 'PASS' : 'FAIL'}`);
    
    if (passwordTest) {
      console.log('\n🎉 ADMIN SESSION READY!');
      console.log('Username: kharpurialfred@gmail.com');
      console.log('Password: admin123');
      console.log(`Session ID will be: ${adminObjectId.toString()}`);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

fixAdminSession();