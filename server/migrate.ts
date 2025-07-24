#!/usr/bin/env tsx

import { dataMigration } from './data-migration';

async function runMigration() {
  console.log('🚀 Starting MongoDB Migration Process...');
  console.log('=====================================');
  
  try {
    // Run the migration
    const stats = await dataMigration.migrate();
    
    console.log('\n🎉 Migration completed successfully!');
    console.log('=====================================');
    console.log('📊 Final Statistics:');
    console.log(`  Users: ${stats.users}`);
    console.log(`  Business Profiles: ${stats.businessProfiles}`);
    console.log(`  Inventory Items: ${stats.inventoryItems}`);
    console.log(`  Transactions: ${stats.transactions}`);
    console.log(`  Cash Entries: ${stats.cashEntries}`);
    console.log(`  Credit Entries: ${stats.creditEntries}`);
    console.log(`  Business Drivers: ${stats.businessDrivers}`);
    console.log(`  Leads: ${stats.leads}`);
    
    // Validate the migration
    console.log('\n🔍 Validating migration...');
    const isValid = await dataMigration.validateMigration();
    
    if (isValid) {
      console.log('\n✅ Migration validation passed!');
      console.log('Your data has been successfully migrated to MongoDB.');
      console.log('\nNext steps:');
      console.log('1. Update your application to use MongoDB');
      console.log('2. Test all functionality');
      console.log('3. Switch over to MongoDB permanently');
    } else {
      console.log('\n❌ Migration validation failed!');
      console.log('Please check the logs above for details.');
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
runMigration();