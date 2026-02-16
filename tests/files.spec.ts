import { test } from "@japa/runner";
import { StorageService } from "@/storage";
import { createS3Client } from "@/s3-client";
import { useEnv } from "@/env";

const env = useEnv();
const s3Client = createS3Client(env);
const storage = new StorageService(s3Client, env.S3_BUCKET);

test.group("POST /files", (group) => {
  const uploadedKeys: string[] = [];

  group.teardown(async () => {
    for (const key of uploadedKeys) {
      await storage.delete(key);
    }
  });

  test("uploads a file via multipart form", async ({ assert, client }) => {
    const response = await client
      .post("/files")
      .field("name", "test")
      .file("file", Buffer.from("hello world"), { filename: "test.txt" });

    response.assertStatus(201);

    const body = response.body();
    assert.exists(body.key);
    assert.equal(body.originalName, "test.txt");
    assert.equal(body.size, Buffer.byteLength("hello world"));
    assert.equal(body.mimetype, "text/plain");

    uploadedKeys.push(body.key);

    // Verify file exists in S3
    const exists = await storage.exists(body.key);
    assert.isTrue(exists);
  });

  test("returns 400 when no file is provided", async ({ client }) => {
    const response = await client.post("/files");
    response.assertStatus(400);
    response.assertBody({ error: "No file provided" });
  });
});
