import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let storageMode = 'disconnected';

export function getStorageMode() {
  return storageMode;
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return { mode: storageMode, uri: mongoose.connection.host };
  }

  if (env.mongodbUri && !env.isTest) {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    storageMode = 'mongodb-atlas';
    return { mode: storageMode };
  }

  if (env.isTest || env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    storageMode = env.isTest ? 'mongodb-memory-test' : 'mongodb-memory-dev';
    return { mode: storageMode };
  }

  throw new Error(
    'No MONGODB_URI configured. Set MONGODB_URI in backend/.env (MongoDB Atlas) or set USE_IN_MEMORY_DB=true for local development.'
  );
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  storageMode = 'disconnected';
}
