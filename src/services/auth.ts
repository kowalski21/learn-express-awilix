import type { Cradle } from "../container.js";
import { createAuth } from "../auth.js";

export const auth = ({ db, env }: Cradle) => createAuth(db, env);
