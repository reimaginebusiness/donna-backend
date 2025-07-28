import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function testAdminLogin() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    console.log('=== TESTING ADMIN LOGIN ===');
    
    // Check what's actually in the database
    const allUsers = await db.collection('users').find({}).toArray();
    console.log(`Found ${allUsers.length} users in database:`);
    
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. Username: ${user.username}, Email: ${user.email}`);
      console.log(`   Password: ${user.password}`);
      console.log(`   Role: ${user.role}, Active: ${user.isActive}`);
    });
    
    // Test login with the original admin password
    const adminUser = await db.collection('users').findOne({ username: 'admin' });
    if (adminUser) {
      console.log('\n=== PASSWORD TESTING ===');
      const testPasswords = ['admin123', 'admin', 'password', 'test123'];
      
      for (const pwd of testPasswords) {
        const result = await bcrypt.compare(pwd, adminUser.password);
        console.log(`Password "${pwd}": ${result ? 'PASS' : 'FAIL'}`);
        if (result) {
          console.log(`✅ Correct password found: ${pwd}`);
          break;
        }
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

testAdminLogin();