import { asValue, createContainer } from "awilix";
import { useEnv, type Env } from "./env";
import { useLogger } from "./logger";
import { createTusServer } from "./tus";
import { createS3Client, createS3ClientConfig } from "./s3-client";
import { StorageService } from "./storage";
import { createDb, type Db, type DbConnection } from "./db";
import { createAuth, type Auth } from "./auth";
import { createRedis } from "./redis";
import { EventBus } from "./event-bus";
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
