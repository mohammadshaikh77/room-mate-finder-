import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer;

const connectWithUri = async (uri) => {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });
  console.log(`MongoDB connected: ${uri.includes("mongodb-memory-server") ? "in-memory" : uri}`);
};

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (uri && uri !== "memory") {
    try {
      await connectWithUri(uri);
      return;
    } catch (err) {
      console.error("MongoDB connection error", err.message);
      console.warn("Falling back to in-memory Mongo instance for development.");
    }
  }

  if (!mongoServer) {
    mongoServer = await MongoMemoryServer.create();
  }
  const memUri = mongoServer.getUri();
  await connectWithUri(memUri);

  const cleanup = async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = null;
    }
    process.exit(0);
  };

  process.once("SIGINT", cleanup);
  process.once("SIGTERM", cleanup);
};
