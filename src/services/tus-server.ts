import type { Cradle } from "../container.js";
import { createTusServer } from "../tus.js";
import { createS3ClientConfig } from "../s3-client.js";

export const tusServer = ({ env, logger }: Cradle) =>
  createTusServer({
    s3ClientConfig: createS3ClientConfig(env),
    bucket: env.S3_BUCKET,
    path: "/uploads",
    logger,
  });
