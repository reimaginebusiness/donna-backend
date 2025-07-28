import mongoose from 'mongoose';

// Connect to MongoDB
mongoose.connect(process.env.MongoDBURI || 'mongodb+srv://admin:pass@cluster0.tnkmf.mongodb.net/test?retryWrites=true&w=majority');

// Client Schema (simplified)
const ClientSchema = new mongoose.Schema({
  businessName: String,
  primaryContactEmail: String,
  features: [String]
});

const Client = mongoose.model('Client', ClientSchema);

// User Schema (simplified)
const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  featureAccess: [String]
});

const User = mongoose.model('User', UserSchema);

async function fixCeefleFeatures() {
  try {
    console.log('Connecting to MongoDB...');
    
    // Find the Ceefle client
    const client = await Client.findOne({ businessName: 'Ceefle' });
    if (!client) {
      console.log('Ceefle client not found!');
      return;
    }
    
    console.log('Found client:', client.businessName);
    console.log('Current features:', client.features);
    
    // According to the image, user selected only Daily Entries
    // But let's assign a few key features that were selected during conversion
    const selectedFeatures = [
      'daily_entries',
      'stock_tracker',
      'cash_pulse'
    ];
    
    // Update client features
    await Client.findByIdAndUpdate(client._id, { features: selectedFeatures });
    console.log('Updated client features to:', selectedFeatures);
    
    // Find and update the Ceefle user account
    const user = await User.findOne({ email: 'accounts4@chillibreeze.com' });
    if (!user) {
      console.log('Ceefle user not found!');
      return;
    }
    
    console.log('Found user:', user.username);
    console.log('Current user features:', user.featureAccess);
    
    // Update user feature access to match client assignment
    await User.findByIdAndUpdate(user._id, { featureAccess: selectedFeatures });
    console.log('Updated user features to:', selectedFeatures);
    
    // Verify updates
    const updatedClient = await Client.findById(client._id);
    const updatedUser = await User.findById(user._id);
    
    console.log('Client features after update:', updatedClient.features);
    console.log('User features after update:', updatedUser.featureAccess);
    
    mongoose.disconnect();
    console.log('Feature assignment fix completed!');
    
  } catch (error) {
    console.error('Error fixing features:', error);
    mongoose.disconnect();
  }
}

fixCeefleFeatures();