import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";

/* Atlas SRV lookups fail on some office networks' resolvers; public DNS is reliable. */
dns.setServers(["8.8.8.8", "8.8.4.4", ...dns.getServers()]);

mongoose.set("strictQuery", true);

export async function connectDatabase(uri = env.MONGODB_URI): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  await mongoose.connect(uri, { maxPoolSize: 20, serverSelectionTimeoutMS: 15000 });
  logger.info(`MongoDB connected (${mongoose.connection.name})`);
  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
