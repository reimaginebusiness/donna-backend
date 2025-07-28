import { connectMongoDB } from './mongodb-connection';
import { User } from './mongodb-models';
import bcrypt from 'bcrypt';

async function setupAdmin() {
  await connectMongoDB();
  
  try {
    // Check if admin user exists
    const existingAdmin = await User.findOne({ 
      $or: [
        { username: 'admin' },
        { email: 'kharpurialfred@gmail.com' }
      ]
    });
    
    if (existingAdmin) {
      // Update existing admin with email
      existingAdmin.email = 'kharpurialfred@gmail.com';
      existingAdmin.username = 'admin';
      existingAdmin.role = 'admin';
      existingAdmin.updatedAt = new Date();
      await existingAdmin.save();
      console.log('Admin user updated with email:', existingAdmin.email);
    } else {
      // Create new admin user
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      const adminUser = new User({
        username: 'admin',
        email: 'kharpurialfred@gmail.com',
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        featureAccess: [
          'daily_entries', 'stock_tracker', 'cash_pulse', 'profit_lens',
          'business_drivers', 'agent_dashboard', 'ai_dashboards', 'generative_ai',
          'admin_panel', 'ai_testing'
        ],
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      await adminUser.save();
      console.log('New admin user created with email:', adminUser.email);
    }
    
    // Verify the admin user
    const admin = await User.findOne({ email: 'kharpurialfred@gmail.com' });
    console.log('Final admin user:', {
      username: admin?.username,
      email: admin?.email,
      role: admin?.role,
      id: admin?._id
    });
    
  } catch (error) {
    console.error('Error setting up admin:', error);
  }
}

setupAdmin();