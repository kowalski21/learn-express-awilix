import type { AwilixContainer } from "awilix";
import type { Cradle } from "../container";
import type { Auth } from "../auth";

type AuthSession = NonNullable<
  Awaited<ReturnType<Auth["api"]["getSession"]>>
>;

declare global {
  namespace Express {
    interface Request {
      container: AwilixContainer<Cradle>;
      user?: AuthSession["user"];
      session?: AuthSession["session"];
    }
  }
}
