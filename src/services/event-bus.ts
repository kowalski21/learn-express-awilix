import type { Cradle } from "../container.js";
import { EventBus } from "../event-bus.js";

export const eventBus = ({ redis, logger, env }: Cradle) =>
  new EventBus(redis, logger, env.REDIS_EVENTS_QUEUE);
