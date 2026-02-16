import { test } from "@japa/runner";
import { StorageService } from "@/storage";
import { createS3Client } from "@/s3-client";
import { useEnv } from "@/env";

const env = useEnv();
const s3Client = createS3Client(env);
const storage = new StorageService(s3Client, env.S3_BUCKET);

test.group("StorageService", (group) => {
  const testPrefix = `test-${Date.now()}`;
  const testFile = `${testPrefix}/hello.txt`;

  group.teardown(async () => {
    // Clean up all test files
    for await (const key of storage.list(testPrefix)) {
      await storage.delete(key);
    }
  });

  test("write and read a file", async ({ assert }) => {
    await storage.write(testFile, "hello world", "text/plain");

    const stream = await storage.read(testFile);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const content = Buffer.concat(chunks).toString();

    assert.equal(content, "hello world");
  });

  test("stat returns size and modified date", async ({ assert }) => {
    const result = await storage.stat(testFile);

    assert.equal(result.size, Buffer.byteLength("hello world"));
    assert.instanceOf(result.modified, Date);
  });

  test("exists returns true for existing file", async ({ assert }) => {
    const result = await storage.exists(testFile);
    assert.isTrue(result);
  });

  test("exists returns false for missing file", async ({ assert }) => {
    const result = await storage.exists(`${testPrefix}/nonexistent.txt`);
    assert.isFalse(result);
  });

  test("list files by prefix", async ({ assert }) => {
    await storage.write(`${testPrefix}/a.txt`, "a");
    await storage.write(`${testPrefix}/b.txt`, "b");

    const keys: string[] = [];
    for await (const key of storage.list(testPrefix)) {
      keys.push(key);
    }

    assert.isTrue(keys.includes(`${testPrefix}/a.txt`));
    assert.isTrue(keys.includes(`${testPrefix}/b.txt`));
    assert.isTrue(keys.includes(testFile));
  });

  test("copy a file", async ({ assert }) => {
    const dest = `${testPrefix}/copy.txt`;
    await storage.copy(testFile, dest);

    const stream = await storage.read(dest);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const content = Buffer.concat(chunks).toString();

    assert.equal(content, "hello world");
  });

  test("delete a file", async ({ assert }) => {
    const toDelete = `${testPrefix}/to-delete.txt`;
    await storage.write(toDelete, "delete me");
    await storage.delete(toDelete);

    const result = await storage.exists(toDelete);
    assert.isFalse(result);
  });
});
