import { test } from "@japa/runner";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { createDb } from "@/db";
import { user } from "@/db/schema";
import { useEnv } from "@/env";

const env = useEnv();
const { db, connection } = createDb(env.DATABASE_URL);

test.group("database", (group) => {
  group.teardown(async () => {
    await db.delete(user);
    await connection.end();
  });

  test("insert and query a user", async ({ assert }) => {
    const id = crypto.randomUUID();
    const [inserted] = await db
      .insert(user)
      .values({
        id,
        name: "Test User",
        email: "test@example.com",
        username: "testuser",
        displayUsername: "TestUser",
      })
      .returning();

    assert.equal(inserted.name, "Test User");
    assert.equal(inserted.email, "test@example.com");
    assert.equal(inserted.username, "testuser");
    assert.equal(inserted.displayUsername, "TestUser");
    assert.exists(inserted.id);
    assert.exists(inserted.createdAt);

    const [found] = await db
      .select()
      .from(user)
      .where(eq(user.id, inserted.id));

    assert.equal(found.name, "Test User");
    assert.equal(found.email, "test@example.com");
  });
});
