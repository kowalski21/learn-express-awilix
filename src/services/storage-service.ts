import type { Cradle } from "../container.js";
import { StorageService } from "../storage.js";

export const storageService = ({ s3Client, env }: Cradle) =>
  new StorageService(s3Client, env.S3_BUCKET);
