import { asValue, createContainer, InjectionMode } from "awilix";
import type { Env } from "./env.js";
import type { Logger } from "pino";
import type { Server as TusServer } from "@tus/server";
import type { S3Client } from "@aws-sdk/client-s3";
import type { Redis } from "ioredis";
import type { StorageService } from "./storage.js";
import type { Db, DbConnection } from "./db/index.js";
import type { Auth } from "./auth.js";
import type { EventBus } from "./event-bus.js";
import { useEnv } from "./env.js";
import { useLogger } from "./logger.js";
import { createS3Client } from "./s3-client.js";
import { createRedis } from "./redis.js";
import { createDb } from "./db/index.js";
import { loadServices } from "./lib/service-loader.js";
import * as appServices from "./services/index.js";

export interface Cradle {
  env: Env;
  logger: Logger;
  s3Client: S3Client;
  storageService: StorageService;
  tusServer: TusServer;
  db: Db;
  dbConnection: DbConnection;
  auth: Auth;
  redis: Redis;
  eventBus: EventBus;
}

const container = createContainer<Cradle>({
  injectionMode: InjectionMode.PROXY,
});

export function setupContainer(): void {
  const env = useEnv();
  const logger = useLogger();
  const s3Client = createS3Client(env);
  const redis = createRedis(env);
  const { db, connection: dbConnection } = createDb(env.DATABASE_URL);

  container.register({
    env: asValue(env),
    logger: asValue(logger),
    s3Client: asValue(s3Client),
    redis: asValue(redis),
    db: asValue(db),
    dbConnection: asValue(dbConnection),
  });

  loadServices(container, appServices);
}

export default container;
