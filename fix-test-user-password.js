import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

// MongoDB connection
const mongoUri = process.env.MongoDBURI;

// User schema (simplified)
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

async function fixTestUserPassword() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Find the test user
    const testUser = await User.findOne({ email: 'reimaginebusiness2025@gmail.com' });
    if (!testUser) {
      console.log('Test user not found');
      return;
    }

    console.log('Found test user:', testUser.username);
    console.log('Current password hash:', testUser.password);

    // Create new password hash
    const newPassword = 'donna2025';
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    console.log('New password hash:', hashedPassword);

    // Update the user's password
    await User.findByIdAndUpdate(testUser._id, { 
      password: hashedPassword,
      updatedAt: new Date()
    });

    console.log('Password updated successfully');

    // Test the new password
    const updatedUser = await User.findById(testUser._id);
    const isValid = await bcrypt.compare(newPassword, updatedUser.password);
    console.log('Password verification test:', isValid);

    mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
}

fixTestUserPassword();