import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins";
import { toNodeHandler } from "better-auth/node";
import type { Db } from "./db/index.js";
import type { Env } from "./env.js";

export function createAuth(db: Db, env: Env) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: "pg" }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
    },
    plugins: [username()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

export function createAuthHandler(auth: Auth) {
  return toNodeHandler(auth);
}

export { fromNodeHeaders } from "better-auth/node";
