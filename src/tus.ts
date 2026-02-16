import { Server } from "@tus/server";
import { S3Store } from "@tus/s3-store";
import type { S3ClientConfig } from "@aws-sdk/client-s3";
import type { Logger } from "pino";

interface TusOptions {
  s3ClientConfig: S3ClientConfig;
  bucket: string;
  path: string;
  logger: Logger;
}

export function createTusServer({ s3ClientConfig, bucket, path, logger }: TusOptions): Server {
  return new Server({
    path,
    datastore: new S3Store({
      s3ClientConfig: { ...s3ClientConfig, bucket },
      useTags: false,
    }),
    async onUploadCreate(_req, upload) {
      logger.info({ uploadId: upload.id, size: upload.size }, "upload created");
      return {};
    },
    async onUploadFinish(_req, upload) {
      logger.info({ uploadId: upload.id, size: upload.size, offset: upload.offset }, "upload finished");
      return {};
    },
  });
}
