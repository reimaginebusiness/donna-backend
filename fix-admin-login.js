import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function fixAdminLogin() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // Delete all admin users completely
    await db.collection('users').deleteMany({ 
      $or: [
        { username: 'admin' }, 
        { email: 'kharpurialfred@gmail.com' },
        { role: 'admin' }
      ]
    });
    console.log('Deleted all existing admin users');
    
    // Create a fresh admin with a known working password
    const password = 'admin123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Verify the hash works immediately
    const testVerify = await bcrypt.compare(password, hashedPassword);
    console.log('Password verification test:', testVerify);
    
    if (!testVerify) {
      throw new Error('Password hashing verification failed');
    }
    
    const newAdmin = {
      id: 1, // Use simple numeric ID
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
    
    const result = await db.collection('users').insertOne(newAdmin);
    console.log('New admin user created with ID:', result.insertedId);
    
    // Double check the user was created correctly
    const verifyAdmin = await db.collection('users').findOne({ username: 'admin' });
    if (verifyAdmin) {
      console.log('Admin user verified in database:');
      console.log('- Username:', verifyAdmin.username);
      console.log('- Email:', verifyAdmin.email);
      console.log('- Role:', verifyAdmin.role);
      
      // Test the password again
      const finalTest = await bcrypt.compare(password, verifyAdmin.password);
      console.log('Final password test:', finalTest);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

fixAdminLogin();