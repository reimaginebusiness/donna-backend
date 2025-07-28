import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

// MongoDB connection
const mongoUri = process.env.MongoDBURI;

// User schema
const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  role: String,
  isActive: Boolean,
  emailVerified: Boolean,
  featureAccess: [String],
  companyName: String,
  country: String,
  createdAt: Date,
  updatedAt: Date
});

const User = mongoose.model('User', userSchema);

async function resetTestUser() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Find and update the test user
    const testUser = await User.findOne({ 
      $or: [
        { email: 'reimaginebusiness2025@gmail.com' },
        { username: 'Test for Donna' }
      ]
    });

    if (!testUser) {
      console.log('Test user not found');
      process.exit(1);
    }

    console.log('Found test user:', testUser.username, testUser.email);

    // Hash the new password
    const newPassword = 'donna2025';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update the password
    const result = await User.findByIdAndUpdate(testUser._id, { 
      password: hashedPassword,
      updatedAt: new Date()
    }, { new: true });

    console.log('Password updated successfully for:', result.username);
    
    // Verify the password works
    const isValid = await bcrypt.compare(newPassword, result.password);
    console.log('Password verification test:', isValid ? 'PASS' : 'FAIL');

    if (isValid) {
      console.log('✅ Test user can now login with:');
      console.log('Username: Test for Donna');
      console.log('Password: donna2025');
    }

    await mongoose.disconnect();
    console.log('Password reset complete!');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

resetTestUser();