import fs from "node:fs/promises";
import path from "node:path";
import type { AwilixContainer } from "awilix";
import type { Cradle } from "./container.js";
import type { EventBus, EventData, SubscriberConfig } from "./event-bus.js";
import type { Logger } from "pino";

export type SubscriberArgs<T = unknown> = {
  event: EventData<T>;
  container: AwilixContainer<Cradle>;
};

export async function loadSubscribers(
  eventBus: EventBus,
  container: AwilixContainer<Cradle>,
  logger: Logger,
): Promise<void> {
  const subscribersDir = path.join(import.meta.dirname, "subscribers");

  let entries: string[];
  try {
    entries = await fs.readdir(subscribersDir);
  } catch {
    return;
  }

  const tsFiles = entries.filter((f) => f.endsWith(".ts"));

  for (const file of tsFiles) {
    const filePath = path.join(subscribersDir, file);
    const mod = await import(filePath);

    const handler = mod.default as (args: SubscriberArgs) => Promise<void>;
    const config = mod.config as SubscriberConfig;

    if (!handler || !config?.event) {
      logger.warn(`Subscriber file "${file}" missing default export or config, skipping`);
      continue;
    }

    const events = Array.isArray(config.event) ? config.event : [config.event];

    for (const event of events) {
      eventBus.subscribe(event, async (eventData) => {
        await handler({ event: eventData, container });
      });
    }

    logger.info(`Registered subscriber "${file}" for events: ${events.join(", ")}`);
  }
}
