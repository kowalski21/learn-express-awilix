import "dotenv/config";
import { z } from "zod/v4";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  APP_DIR: z.coerce.boolean(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  LOG_STYLE: z.enum(["pretty", "raw"]).default("pretty"),
  S3_ENDPOINT: z.string().default("http://localhost:9008"),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("uploads"),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),
  DATABASE_URL: z.string().default("postgres://localhost:5432/app"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  REDIS_EVENTS_QUEUE: z.string().default("events"),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:8000"),
});

export type Env = z.infer<typeof envSchema>;

export function useEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("Invalid environment variables:", result.error.format());
    process.exit(1);
  }

  return result.data;
}
