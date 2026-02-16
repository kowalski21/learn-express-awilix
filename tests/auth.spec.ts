import { test } from "@japa/runner";
import { createDb } from "@/db";
import { user, session, account } from "@/db/schema";
import { useEnv } from "@/env";

const env = useEnv();
const { db, connection } = createDb(env.DATABASE_URL);

test.group("auth", (group) => {
  group.teardown(async () => {
    await db.delete(session);
    await db.delete(account);
    await db.delete(user);
    await connection.end();
  });

  test("sign up with email and password", async ({ client, assert }) => {
    const response = await client
      .post("/api/auth/sign-up/email")
      .json({
        name: "Auth User",
        email: "auth@example.com",
        password: "supersecretpassword123",
        username: "authuser",
      });

    response.assertStatus(200);
    assert.exists(response.body().user);
    assert.equal(response.body().user.email, "auth@example.com");
    assert.equal(response.body().user.username, "authuser");
  });

  test("sign in with username", async ({ client, assert }) => {
    const response = await client
      .post("/api/auth/sign-in/username")
      .json({
        username: "authuser",
        password: "supersecretpassword123",
      });

    response.assertStatus(200);
    assert.exists(response.body().token);
    assert.exists(response.body().user);
  });

  test("GET /api/me returns 401 without auth", async ({ client }) => {
    const response = await client.get("/api/me");
    response.assertStatus(401);
  });

  test("GET /api/me returns user with valid session", async ({
    client,
    assert,
  }) => {
    const signInResponse = await client
      .post("/api/auth/sign-in/username")
      .json({
        username: "authuser",
        password: "supersecretpassword123",
      });

    const setCookie = signInResponse.headers()["set-cookie"];
    assert.exists(setCookie);

    const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
    const cookieHeader = cookies.map((c: string) => c.split(";")[0]).join("; ");

    const meResponse = await client
      .get("/api/me")
      .header("cookie", cookieHeader);

    meResponse.assertStatus(200);
    assert.exists(meResponse.body().user);
    assert.equal(meResponse.body().user.email, "auth@example.com");
  });
});
