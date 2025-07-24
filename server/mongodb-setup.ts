#!/usr/bin/env tsx

import { connectMongoDB, disconnectMongoDB } from './mongodb-connection';

async function setupMongoDB() {
  console.log('🔧 MongoDB Setup & Connection Test');
  console.log('===================================');
  
  try {
    console.log('📡 Testing MongoDB connection...');
    await connectMongoDB();
    
    console.log('✅ Connection successful!');
    console.log('🎉 MongoDB is ready for migration');
    
    await disconnectMongoDB();
    
    console.log('\n📋 Next Steps:');
    console.log('1. Run migration: npx tsx server/migrate.ts');
    console.log('2. Validate data integrity');
    console.log('3. Switch application to MongoDB');
    
  } catch (error: any) {
    console.error('❌ Connection failed:', error.message);
    
    if (error.message.includes('MONGODB_URI')) {
      console.log('\n🔧 Solution: Configure MongoDB URI secret');
      console.log('The MONGODB_URI environment variable needs to be set.');
    } else if (error.message.includes('IP') || error.message.includes('whitelist')) {
      console.log('\n🔧 Solution: Configure IP Whitelisting');
      console.log('1. Go to MongoDB Atlas Dashboard');
      console.log('2. Navigate to Network Access');
      console.log('3. Add IP: 0.0.0.0/0 (allow all IPs)');
      console.log('4. Wait 2-5 minutes for propagation');
      console.log('5. Retry connection');
    } else {
      console.log('\n🔧 General troubleshooting:');
      console.log('1. Verify MongoDB URI format');
      console.log('2. Check database credentials');
      console.log('3. Ensure cluster is running');
    }
    
    process.exit(1);
  }
}

setupMongoDB();