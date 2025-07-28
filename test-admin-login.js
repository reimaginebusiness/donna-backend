import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function testAdmin() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // Check admin user password format
    const admin = await db.collection('users').findOne({ username: 'admin' });
    console.log('Admin user found:', {
      username: admin?.username,
      email: admin?.email,
      passwordFormat: admin?.password?.substring(0, 10) + '...',
      passwordLength: admin?.password?.length
    });
    
    // Check new client user password format
    const clientUser = await db.collection('users').findOne({ username: 'babit_ceefle' });
    console.log('Client user found:', {
      username: clientUser?.username,
      email: clientUser?.email,
      passwordFormat: clientUser?.password?.substring(0, 10) + '...',
      passwordLength: clientUser?.password?.length
    });
    
    // Test bcrypt comparison with admin password
    if (admin?.password) {
      const testPassword = 'admin123';
      console.log('Testing admin password with bcrypt...');
      try {
        const isValid = await bcrypt.compare(testPassword, admin.password);
        console.log('Bcrypt comparison result:', isValid);
      } catch (error) {
        console.log('Bcrypt comparison error:', error.message);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

testAdmin();