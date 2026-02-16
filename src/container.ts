import { asValue, createContainer } from "awilix";
import { useEnv, type Env } from "./env.js";
import { useLogger } from "./logger.js";
import { createTusServer } from "./tus.js";
import { createS3Client, createS3ClientConfig } from "./s3-client.js";
import { StorageService } from "./storage.js";
import { createDb, type Db, type DbConnection } from "./db/index.js";
import { createAuth, type Auth } from "./auth.js";
import { createRedis } from "./redis.js";
import { EventBus } from "./event-bus.js";
import type { Logger } from "pino";
import type { Server as TusServer } from "@tus/server";
import type { S3Client } from "@aws-sdk/client-s3";
import type { Redis } from "ioredis";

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

const env = useEnv();
const logger = useLogger();
const s3Client = createS3Client(env);
const { db, connection: dbConnection } = createDb(env.DATABASE_URL);
const auth = createAuth(db, env);
const redis = createRedis(env);
const eventBus = new EventBus(redis, logger, env.REDIS_EVENTS_QUEUE);

const container = createContainer<Cradle>();

container.register({
  env: asValue(env),
  logger: asValue(logger),
  s3Client: asValue(s3Client),
  storageService: asValue(new StorageService(s3Client, env.S3_BUCKET)),
  tusServer: asValue(
    createTusServer({
      s3ClientConfig: createS3ClientConfig(env),
      bucket: env.S3_BUCKET,
      path: "/uploads",
      logger,
    }),
  ),
  db: asValue(db),
  dbConnection: asValue(dbConnection),
  auth: asValue(auth),
  redis: asValue(redis),
  eventBus: asValue(eventBus),
});

export default container;
