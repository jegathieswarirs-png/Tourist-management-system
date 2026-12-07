import mongoose from 'mongoose';

const mongoUri =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tourism_management';

export async function connectDB() {
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
}
