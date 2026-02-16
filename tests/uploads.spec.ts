import { test } from "@japa/runner";

test.group("tus uploads", () => {
  test("POST /uploads creates an upload", async ({ assert, client }) => {
    const response = await client
      .post("/uploads")
      .header("Tus-Resumable", "1.0.0")
      .header("Upload-Length", "5");

    response.assertStatus(201);
    assert.exists(response.header("location"));
    assert.equal(response.header("tus-resumable"), "1.0.0");
  });

  test("full upload flow: create then patch", async ({ assert, client }) => {
    const body = "hello";

    // Step 1: Create the upload
    const createResponse = await client
      .post("/uploads")
      .header("Tus-Resumable", "1.0.0")
      .header("Upload-Length", String(Buffer.byteLength(body)));

    createResponse.assertStatus(201);
    const location = createResponse.header("location");
    assert.exists(location);

    // Step 2: Upload the data via PATCH
    const uploadUrl = new URL(location!).pathname;
    const patchResponse = await client
      .patch(uploadUrl)
      .header("Tus-Resumable", "1.0.0")
      .header("Upload-Offset", "0")
      .header("Content-Type", "application/offset+octet-stream")
      .setup((req) => {
        req.request.send(Buffer.from(body));
      });

    patchResponse.assertStatus(204);
    assert.equal(patchResponse.header("upload-offset"), String(Buffer.byteLength(body)));
  });

  test("OPTIONS /uploads returns tus capabilities", async ({ assert, client }) => {
    const response = await client
      .options("/uploads")
      .header("Tus-Resumable", "1.0.0");

    response.assertStatus(204);
    assert.exists(response.header("tus-version"));
  });
});
