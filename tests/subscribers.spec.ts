import { test } from "@japa/runner";
import fs from "node:fs/promises";
import path from "node:path";
import { Redis } from "ioredis";
import { asValue, createContainer } from "awilix";
import { EventBus, type EventData } from "@/event-bus";
import { loadSubscribers } from "@/subscribers";
import type { Cradle } from "@/container";
import pino from "pino";

const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const logger = pino({ level: "silent" });

function uniqueQueue() {
  return `test-subs-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function waitFor(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test.group("Subscriber auto-loading", (group) => {
  const buses: EventBus[] = [];
  const tempFiles: string[] = [];

  const subscribersDir = path.join(import.meta.dirname, "../src/subscribers");

  group.teardown(async () => {
    for (const bus of buses) {
      await bus.shutdown();
    }
    for (const file of tempFiles) {
      await fs.unlink(file).catch(() => {});
    }
    redis.disconnect();
  });

  async function createBus() {
    const bus = new EventBus(redis, logger, uniqueQueue());
    buses.push(bus);
    return bus;
  }

  async function writeSubscriber(filename: string, code: string) {
    const filePath = path.join(subscribersDir, filename);
    await fs.writeFile(filePath, code, "utf-8");
    tempFiles.push(filePath);
    return filePath;
  }

  test("loadSubscribers discovers and registers subscriber files", async ({ assert }) => {
    const received: EventData[] = [];

    // Write a temp subscriber that pushes to a global array
    const globalKey = `__test_received_${Date.now()}`;
    (globalThis as any)[globalKey] = received;

    await writeSubscriber(
      `_test_sub_${Date.now()}.ts`,
      `
const key = "${globalKey}";
export const config = { event: "test.loaded" };
export default async ({ event }) => {
  (globalThis as any)[key].push(event);
};
`,
    );

    const bus = await createBus();
    const container = createContainer<Cradle>();
    container.register({ logger: asValue(logger) } as any);

    await loadSubscribers(bus, container, logger);
    await bus.start();

    await bus.emit({ name: "test.loaded", data: { ok: true } });
    await waitFor(500);

    assert.lengthOf(received, 1);
    assert.equal(received[0].name, "test.loaded");
    assert.deepEqual(received[0].data, { ok: true });

    delete (globalThis as any)[globalKey];
  });

  test("subscriber config with multiple events registers for all", async ({ assert }) => {
    const received: EventData[] = [];
    const globalKey = `__test_multi_${Date.now()}`;
    (globalThis as any)[globalKey] = received;

    await writeSubscriber(
      `_test_multi_${Date.now()}.ts`,
      `
const key = "${globalKey}";
export const config = { event: ["order.created", "order.updated"] };
export default async ({ event }) => {
  (globalThis as any)[key].push(event);
};
`,
    );

    const bus = await createBus();
    const container = createContainer<Cradle>();
    container.register({ logger: asValue(logger) } as any);

    await loadSubscribers(bus, container, logger);
    await bus.start();

    await bus.emit([
      { name: "order.created", data: { id: 1 } },
      { name: "order.updated", data: { id: 2 } },
    ]);
    await waitFor(500);

    assert.lengthOf(received, 2);
    const names = received.map((e) => e.name);
    assert.includeMembers(names, ["order.created", "order.updated"]);

    delete (globalThis as any)[globalKey];
  });

  test("subscriber handler receives container in args", async ({ assert }) => {
    let receivedContainer: any = null;
    const globalKey = `__test_container_${Date.now()}`;
    (globalThis as any)[globalKey] = (c: any) => {
      receivedContainer = c;
    };

    await writeSubscriber(
      `_test_container_${Date.now()}.ts`,
      `
const key = "${globalKey}";
export const config = { event: "test.container" };
export default async ({ container }) => {
  (globalThis as any)[key](container);
};
`,
    );

    const bus = await createBus();
    const container = createContainer<Cradle>();
    container.register({ logger: asValue(logger) } as any);

    await loadSubscribers(bus, container, logger);
    await bus.start();

    await bus.emit({ name: "test.container", data: {} });
    await waitFor(500);

    assert.isNotNull(receivedContainer);
    assert.property(receivedContainer, "resolve");

    delete (globalThis as any)[globalKey];
  });
});
