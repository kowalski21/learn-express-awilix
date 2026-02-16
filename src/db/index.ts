import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

export function createDb(databaseUrl: string) {
  const connection = postgres(databaseUrl);
  const db = drizzle(connection, { schema });
  return { db, connection };
}

export type Db = ReturnType<typeof createDb>["db"];
export type DbConnection = ReturnType<typeof createDb>["connection"];
