import type { SubscriberConfig } from "../event-bus.js";
import type { SubscriberArgs } from "../subscribers.js";

type TestEventData = {
  name: string;
  version: string;
};

export const config: SubscriberConfig = {
  event: "test.event",
};

export default async function handler({ event, container }: SubscriberArgs<TestEventData>) {
  const logger = container.resolve("logger");

  logger.info(event);
}
