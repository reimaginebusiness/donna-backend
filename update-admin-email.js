import { MongoClient } from 'mongodb';

async function updateAdminEmail() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // Update admin user to have email
    const result = await db.collection('users').updateOne(
      { username: 'admin' },
      { 
        $set: { 
          email: 'kharpurialfred@gmail.com',
          updatedAt: new Date()
        } 
      }
    );
    
    console.log('Admin user updated:', result);
    
    // Find the updated admin user
    const adminUser = await db.collection('users').findOne({ username: 'admin' });
    console.log('Updated admin user:', adminUser);
    
  } catch (error) {
    console.error('Error updating admin:', error);
  } finally {
    await client.close();
  }
}

updateAdminEmail();