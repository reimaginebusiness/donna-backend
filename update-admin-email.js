import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

async function updateAdminEmail() {
  const client = new MongoClient(process.env.MongoDBURI);
  
  try {
    await client.connect();
    const db = client.db();
    
    console.log('=== UPDATING ADMIN TO USE EMAIL AS USERNAME ===');
    
    // Get the current admin user
    const currentAdmin = await db.collection('users').findOne({ username: 'admin' });
    
    if (currentAdmin) {
      console.log('Found existing admin:', currentAdmin.username, currentAdmin.email);
      
      // Update the admin to use email as username for simpler login
      const updateResult = await db.collection('users').updateOne(
        { username: 'admin' },
        { 
          $set: { 
            username: 'kharpurialfred@gmail.com',
            updatedAt: new Date()
          }
        }
      );
      
      console.log('Update result:', updateResult.modifiedCount > 0 ? 'SUCCESS' : 'FAILED');
      
      // Verify the update
      const updatedAdmin = await db.collection('users').findOne({ username: 'kharpurialfred@gmail.com' });
      if (updatedAdmin) {
        console.log('\n✅ UPDATED ADMIN USER:');
        console.log('Username:', updatedAdmin.username);
        console.log('Email:', updatedAdmin.email);
        console.log('Password hash:', updatedAdmin.password.substring(0, 20) + '...');
        console.log('Role:', updatedAdmin.role);
        console.log('Active:', updatedAdmin.isActive);
        
        // Test the password
        const passwordTest = await bcrypt.compare('admin123', updatedAdmin.password);
        console.log('Password test result:', passwordTest ? 'PASS' : 'FAIL');
        
        if (passwordTest) {
          console.log('\n🎉 READY FOR LOGIN!');
          console.log('Username: kharpurialfred@gmail.com');
          console.log('Password: admin123');
        }
      }
    } else {
      console.log('No admin user found');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

updateAdminEmail();