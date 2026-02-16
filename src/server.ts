import http from "node:http";
import type { TerminusOptions } from "@godaddy/terminus";
import { createTerminus } from "@godaddy/terminus";
import { useEnv } from "./env.js";
import { useLogger } from "./logger.js";
import createApp from "./app.js";
import container from "./container.js";
import { loadSubscribers } from "./subscribers.js";

const env = useEnv();
const logger = useLogger();

export async function createServer(): Promise<http.Server> {
  const server = http.createServer(await createApp());

  const terminusOptions: TerminusOptions = {
    signals: ["SIGINT", "SIGTERM"],
    healthChecks: {
      "/health": async () => {
        const redis = container.resolve("redis");
        await redis.ping();
      },
    },
    beforeShutdown: async () => {
      logger.info("Shutting down...");
    },
    onSignal: async () => {
      const eventBus = container.resolve("eventBus");
      const redis = container.resolve("redis");
      const dbConnection = container.resolve("dbConnection");

      await eventBus.shutdown();
      redis.disconnect();
      await dbConnection.end();
      logger.info("Cleanup complete");
    },
    onShutdown: async () => {
      logger.info("Server shut down");
    },
  };

  if (env.NODE_ENV !== "development") {
    createTerminus(server, terminusOptions);
  }

  return server;
}

export async function startServer(): Promise<void> {
  const server = await createServer();

  const eventBus = container.resolve("eventBus");
  await loadSubscribers(eventBus, container, logger);
  await eventBus.start();

  server
    .listen(env.PORT, () => {
      logger.info(`Server running on http://localhost:${env.PORT}`);
    })
    .once("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        logger.error(`Port ${env.PORT} is already in use`);
        process.exit(1);
      }

      throw err;
    });
}
