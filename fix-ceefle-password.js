import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

// Connect to MongoDB
mongoose.connect(process.env.MongoDBURI || 'mongodb+srv://admin:pass@cluster0.tnkmf.mongodb.net/test?retryWrites=true&w=majority');

// User Schema (simplified)
const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  role: String
});

const User = mongoose.model('User', UserSchema);

async function fixCeeflePassword() {
  try {
    console.log('Connecting to MongoDB...');
    
    // Find the Ceefle user
    const user = await User.findOne({ username: 'ceefle_user' });
    if (!user) {
      console.log('Ceefle user not found!');
      return;
    }
    
    console.log('Found user:', user.username, user.email);
    console.log('Current password hash:', user.password);
    
    // Generate new password hash
    const newPassword = 'ceefle123';
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    console.log('New password hash:', hashedPassword);
    
    // Update the user's password
    await User.findOneAndUpdate(
      { username: 'ceefle_user' },
      { password: hashedPassword }
    );
    
    console.log('Password updated successfully!');
    
    // Test the new password
    const testPassword = await bcrypt.compare(newPassword, hashedPassword);
    console.log('Password test result:', testPassword);
    
    // Verify in database
    const updatedUser = await User.findOne({ username: 'ceefle_user' });
    console.log('Updated password hash:', updatedUser.password);
    
    mongoose.disconnect();
    console.log('Password fix completed!');
    
  } catch (error) {
    console.error('Error fixing password:', error);
    mongoose.disconnect();
  }
}

fixCeeflePassword();