import { Redis } from "ioredis";
import type { Env } from "./env";

export function createRedis(env: Env): Redis {
  return new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });
}
