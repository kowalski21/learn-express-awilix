import {
  S3Client,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import type { Readable } from "node:stream";

export interface StatResult {
  size: number;
  modified: Date;
}

export interface ReadOptions {
  range?: { start: number; end?: number };
}

export class StorageService {
  constructor(
    private client: S3Client,
    private bucket: string,
  ) {}

  async read(filepath: string, options?: ReadOptions): Promise<Readable> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: filepath,
      Range: options?.range
        ? `bytes=${options.range.start}-${options.range.end ?? ""}`
        : undefined,
    });

    const response = await this.client.send(command);
    return response.Body as Readable;
  }

  async stat(filepath: string): Promise<StatResult> {
    const command = new HeadObjectCommand({
      Bucket: this.bucket,
      Key: filepath,
    });

    const response = await this.client.send(command);
    return {
      size: response.ContentLength!,
      modified: response.LastModified!,
    };
  }

  async exists(filepath: string): Promise<boolean> {
    try {
      await this.stat(filepath);
      return true;
    } catch {
      return false;
    }
  }

  async write(
    filepath: string,
    content: Readable | Buffer | string,
    contentType?: string,
  ): Promise<void> {
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket: this.bucket,
        Key: filepath,
        Body: content,
        ContentType: contentType,
      },
    });

    await upload.done();
  }

  async delete(filepath: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: filepath,
    });

    await this.client.send(command);
  }

  async copy(src: string, dest: string): Promise<void> {
    const command = new CopyObjectCommand({
      Bucket: this.bucket,
      CopySource: `${this.bucket}/${src}`,
      Key: dest,
    });

    await this.client.send(command);
  }

  async move(src: string, dest: string): Promise<void> {
    await this.copy(src, dest);
    await this.delete(src);
  }

  async *list(prefix?: string): AsyncGenerator<string> {
    let continuationToken: string | undefined;

    do {
      const command = new ListObjectsV2Command({
        Bucket: this.bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      });

      const response = await this.client.send(command);

      if (response.Contents) {
        for (const object of response.Contents) {
          if (object.Key) {
            yield object.Key;
          }
        }
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);
  }
}
