import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function updateAdminEmail() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // Remove existing admin user
    const deleteResult = await db.collection('users').deleteMany({ 
      $or: [{ username: 'admin' }, { email: 'kharpurialfred@gmail.com' }]
    });
    console.log('Deleted existing admin users:', deleteResult.deletedCount);
    
    // Create fresh admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    console.log('Generated hash for admin123:', hashedPassword);
    
    const newAdmin = {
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
    console.log('Admin user created:', result.insertedId);
    
    // Verify the updated admin
    const updatedAdmin = await db.collection('users').findOne({ username: 'admin' });
    console.log('Updated admin email:', updatedAdmin?.email);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

updateAdminEmail();