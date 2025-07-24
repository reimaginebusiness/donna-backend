import { MongoDBStorage } from './mongodb-storage';
import { connectMongoDB } from './mongodb-connection';

// Initialize MongoDB connection
connectMongoDB();

// Export MongoDB storage as the main storage interface
export const storage = new MongoDBStorage();

// For backward compatibility, export all storage methods
export default storage;