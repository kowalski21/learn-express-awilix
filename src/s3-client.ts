import { S3Client, type S3ClientConfig } from "@aws-sdk/client-s3";
import type { Env } from "./env.js";

export function createS3ClientConfig(env: Env): S3ClientConfig {
  return {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY ?? "LyWG3NKCnoqeHflU7jiv",
      secretAccessKey: env.S3_SECRET_KEY ?? "y5BnUQVDYLfu2ThFpNOzxm4wr0IJ89vGMZe67gCk",
    },
  };
}

export function createS3Client(env: Env): S3Client {
  return new S3Client(createS3ClientConfig(env));
}
