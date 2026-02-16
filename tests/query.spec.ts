import { test } from "@japa/runner";
import { SQL } from "drizzle-orm";
import { parseQuery } from "@/query/index.js";
import { escapeLikePattern } from "@/query/filters.js";
import { user } from "@/db/schema.js";

test.group("parseQuery", () => {
  test("returns default pagination when no params given", ({ assert }) => {
    const result = parseQuery(user, {});

    assert.isUndefined(result.where);
    assert.deepEqual(result.orderBy, []);
    assert.equal(result.limit, 20);
    assert.equal(result.offset, 0);
    assert.deepEqual(result.meta, { page: 1, limit: 20 });
  });

  test("applies custom page and limit", ({ assert }) => {
    const result = parseQuery(user, { page: "3", limit: "10" });

    assert.equal(result.limit, 10);
    assert.equal(result.offset, 20);
    assert.deepEqual(result.meta, { page: 3, limit: 10 });
  });

  test("enforces max limit", ({ assert }) => {
    const result = parseQuery(user, { limit: "500" }, { maxLimit: 50 });

    assert.equal(result.limit, 50);
    assert.deepEqual(result.meta, { page: 1, limit: 50 });
  });

  test("respects custom defaultLimit and defaultPage", ({ assert }) => {
    const result = parseQuery(
      user,
      {},
      { defaultLimit: 10, defaultPage: 2 },
    );

    assert.equal(result.limit, 10);
    assert.equal(result.offset, 10);
    assert.deepEqual(result.meta, { page: 2, limit: 10 });
  });

  test("equality filter produces a where clause", ({ assert }) => {
    const result = parseQuery(user, {
      filter: { name: { _eq: "Alice" } },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("multiple operators on one field produces a where clause", ({
    assert,
  }) => {
    const result = parseQuery(user, {
      filter: { name: { _eq: "Alice", _neq: "Bob" } },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("unknown filter columns are silently ignored", ({ assert }) => {
    const result = parseQuery(user, {
      filter: { nonexistent: { _eq: "value" } },
    });

    assert.isUndefined(result.where);
  });

  test("_null operator produces a where clause", ({ assert }) => {
    const result = parseQuery(user, {
      filter: { image: { _null: "true" } },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("_in operator produces a where clause", ({ assert }) => {
    const result = parseQuery(user, {
      filter: { name: { _in: "Alice,Bob,Charlie" } },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("_or logical operator produces a where clause", ({ assert }) => {
    const result = parseQuery(user, {
      filter: {
        _or: [
          { name: { _eq: "Alice" } },
          { email: { _eq: "bob@example.com" } },
        ],
      },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("_and logical operator produces a where clause", ({ assert }) => {
    const result = parseQuery(user, {
      filter: {
        _and: [
          { name: { _eq: "Alice" } },
          { email: { _contains: "example" } },
        ],
      },
    });

    assert.instanceOf(result.where, SQL);
  });

  test("sort ascending produces orderBy entries", ({ assert }) => {
    const result = parseQuery(user, { sort: "name" });

    assert.lengthOf(result.orderBy, 1);
    assert.instanceOf(result.orderBy[0], SQL);
  });

  test("sort descending with minus prefix", ({ assert }) => {
    const result = parseQuery(user, { sort: "-createdAt" });

    assert.lengthOf(result.orderBy, 1);
    assert.instanceOf(result.orderBy[0], SQL);
  });

  test("multi-field sort", ({ assert }) => {
    const result = parseQuery(user, { sort: "name,-createdAt" });

    assert.lengthOf(result.orderBy, 2);
  });

  test("unknown sort columns are silently ignored", ({ assert }) => {
    const result = parseQuery(user, { sort: "name,-nonexistent,email" });

    assert.lengthOf(result.orderBy, 2);
  });

  test("invalid query structure throws Zod error", ({ assert }) => {
    assert.throws(() => {
      parseQuery(user, { limit: "not_a_number" });
    });
  });

  test("negative page throws Zod error", ({ assert }) => {
    assert.throws(() => {
      parseQuery(user, { page: "-1" });
    });
  });
});

test.group("escapeLikePattern", () => {
  test("escapes percent sign", ({ assert }) => {
    assert.equal(escapeLikePattern("100%"), "100\\%");
  });

  test("escapes underscore", ({ assert }) => {
    assert.equal(escapeLikePattern("hello_world"), "hello\\_world");
  });

  test("escapes backslash", ({ assert }) => {
    assert.equal(escapeLikePattern("path\\to"), "path\\\\to");
  });

  test("escapes all special characters together", ({ assert }) => {
    assert.equal(escapeLikePattern("a%b_c\\d"), "a\\%b\\_c\\\\d");
  });

  test("returns plain string unchanged", ({ assert }) => {
    assert.equal(escapeLikePattern("hello"), "hello");
  });
});
