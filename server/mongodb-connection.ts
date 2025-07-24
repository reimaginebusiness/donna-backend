import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://alfred:NtNowNTqojC5H75f@donna-dev.ijsxz8h.mongodb.net/?retryWrites=true&w=majority&appName=donna-dev';

export async function connectMongoDB() {
  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(MONGODB_URI, {
        dbName: 'donna_production'
      });
      console.log('✅ MongoDB connected successfully');
    }
    return mongoose.connection;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    throw error;
  }
}

export async function disconnectMongoDB() {
  try {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  } catch (error) {
    console.error('Error disconnecting from MongoDB:', error);
  }
}

// Test the connection
connectMongoDB().catch(console.error);