import { test } from "@japa/runner";
import { eq } from "drizzle-orm";
import { createDb } from "@/db";
import { users } from "@/db/schema";
import { useEnv } from "@/env";

const env = useEnv();
const { db, connection } = createDb(env.DATABASE_URL);

test.group("database", (group) => {
  group.teardown(async () => {
    await db.delete(users);
    await connection.end();
  });

  test("insert and query a user", async ({ assert }) => {
    const [inserted] = await db
      .insert(users)
      .values({ name: "Test User", email: "test@example.com" })
      .returning();

    assert.equal(inserted.name, "Test User");
    assert.equal(inserted.email, "test@example.com");
    assert.exists(inserted.id);
    assert.exists(inserted.createdAt);

    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.id, inserted.id));

    assert.equal(found.name, "Test User");
    assert.equal(found.email, "test@example.com");
  });
});
