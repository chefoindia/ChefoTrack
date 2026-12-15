import http from "node:http";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { connectDatabase, disconnectDatabase } from "./database/connect";
import { createApp } from "./app";
import { initSockets } from "./sockets";
import { startJobs, stopJobs } from "./jobs";
import { ensurePlans } from "./modules/subscriptions/subscriptions.service";
import { Plan } from "./models";

async function main() {
  await connectDatabase(env.MONGODB_URI);
  await Plan.syncIndexes().catch(() => undefined);
  await ensurePlans();
  const app = createApp();
  const server = http.createServer(app);
  initSockets(server);
  server.listen(env.PORT, () => logger.info(`ChefoTrack Core listening on http://localhost:${env.PORT} (API /api/v1, docs /api/docs)`));
  if (env.JOBS_ENABLED) await startJobs();

  const shutdown = async (sig: string) => {
    logger.info(`${sig} received, shutting down`);
    server.close();
    await stopJobs().catch(() => undefined);
    await disconnectDatabase().catch(() => undefined);
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (e) => logger.error(`Unhandled rejection: ${(e as Error)?.stack ?? e}`));
}

main().catch((e) => {
  logger.error(`Failed to start: ${(e as Error).stack ?? e}`);
  process.exit(1);
});
