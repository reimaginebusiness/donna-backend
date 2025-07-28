import mongoose from 'mongoose';

mongoose.connect(process.env.MongoDBURI || 'mongodb+srv://admin:pass@cluster0.tnkmf.mongodb.net/test?retryWrites=true&w=majority');

const ClientSchema = new mongoose.Schema({
  businessName: String,
  primaryContactEmail: String,
  features: [String]
});

const Client = mongoose.model('Client', ClientSchema);

const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  featureAccess: [String]
});

const User = mongoose.model('User', UserSchema);

async function restoreCeefleFeatures() {
  try {
    console.log('Restoring Ceefle features to what was actually selected...');
    
    // Based on the workflow documentation, Ceefle should have these 6 features:
    const correctFeatures = [
      'daily_entries',
      'stock_tracker', 
      'cash_pulse',
      'profit_lens',
      'business_drivers',
      'agent_dashboard'
    ];
    
    console.log('Correct features should be:', correctFeatures);
    
    // Update Ceefle client record
    const client = await Client.findOne({ businessName: 'Ceefle' });
    if (client) {
      await Client.findByIdAndUpdate(client._id, { features: correctFeatures });
      console.log('✅ Updated Ceefle client features');
    }
    
    // Update Ceefle user account
    const user = await User.findOne({ email: 'accounts4@chillibreeze.com' });
    if (user) {
      await User.findByIdAndUpdate(user._id, { featureAccess: correctFeatures });
      console.log('✅ Updated Ceefle user feature access');
    }
    
    // Verify updates
    const updatedClient = await Client.findOne({ businessName: 'Ceefle' });
    const updatedUser = await User.findOne({ email: 'accounts4@chillibreeze.com' });
    
    console.log('Final client features:', updatedClient.features);
    console.log('Final user features:', updatedUser.featureAccess);
    
    mongoose.disconnect();
    console.log('✅ Ceefle features restored to correct selection!');
    
  } catch (error) {
    console.error('Error restoring features:', error);
    mongoose.disconnect();
  }
}

restoreCeefleFeatures();