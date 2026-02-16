import { test } from "@japa/runner";
import { Redis } from "ioredis";
import { EventBus, type EventData } from "@/event-bus";
import pino from "pino";

const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const logger = pino({ level: "silent" });

function uniqueQueue() {
  return `test-events-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function waitFor(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test.group("EventBus", (group) => {
  const buses: EventBus[] = [];

  group.teardown(async () => {
    for (const bus of buses) {
      await bus.shutdown();
    }
    redis.disconnect();
  });

  async function createBus() {
    const bus = new EventBus(redis, logger, uniqueQueue());
    buses.push(bus);
    await bus.start();
    return bus;
  }

  test("emit calls matching subscribers", async ({ assert }) => {
    const bus = await createBus();
    const received: EventData[] = [];

    bus.subscribe("user.created", async (event) => {
      received.push(event);
    });

    await bus.emit({ name: "user.created", data: { id: 1 } });
    await waitFor(500);

    assert.lengthOf(received, 1);
    assert.equal(received[0].name, "user.created");
    assert.deepEqual(received[0].data, { id: 1 });
  });

  test("wildcard subscriber receives all events", async ({ assert }) => {
    const bus = await createBus();
    const received: EventData[] = [];

    bus.subscribe("*", async (event) => {
      received.push(event);
    });

    await bus.emit([
      { name: "order.placed", data: { orderId: 1 } },
      { name: "order.shipped", data: { orderId: 2 } },
    ]);
    await waitFor(500);

    assert.lengthOf(received, 2);
    const names = received.map((e) => e.name);
    assert.includeMembers(names, ["order.placed", "order.shipped"]);
  });

  test("unsubscribe removes handler", async ({ assert }) => {
    const bus = await createBus();
    const received: EventData[] = [];

    const unsubscribe = bus.subscribe("item.added", async (event) => {
      received.push(event);
    });

    unsubscribe();

    await bus.emit({ name: "item.added", data: { itemId: 1 } });
    await waitFor(500);

    assert.lengthOf(received, 0);
  });
});
