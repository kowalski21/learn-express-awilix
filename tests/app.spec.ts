import { test } from "@japa/runner";
import createApp from "@/app";

test.group("app", () => {
  test("GET / returns hello world", async ({ assert, client }) => {
    const response = await client.get("/");

    response.assertStatus(200);
    response.assertBody({ message: "Hello World" });
  });
});
