import { asValue, createContainer } from "awilix";
import { useEnv, type Env } from "./env";
import { useLogger } from "./logger";
import type { Logger } from "pino";

export interface Cradle {
  env: Env;
  logger: Logger;
}

const container = createContainer<Cradle>();

container.register({
  env: asValue(useEnv()),
  logger: asValue(useLogger()),
});

export default container;
