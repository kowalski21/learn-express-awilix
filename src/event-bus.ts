import { Queue, Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { Logger } from "pino";

export type EventData<T = unknown> = {
  name: string;
  data: T;
};

export type EmitOptions = {
  priority?: number;
  attempts?: number;
};

export type EventSubscriber<T = unknown> = (event: EventData<T>) => Promise<void>;

export type SubscriberArgs<T = unknown> = {
  event: EventData<T>;
  container: import("awilix").AwilixContainer<import("./container").Cradle>;
};

export type SubscriberConfig = {
  event: string | string[];
};

export const EventPriority = {
  HIGH: 10,
  DEFAULT: 100,
  LOW: 1000,
} as const;

type SubscriberEntry = {
  id: string;
  handler: EventSubscriber;
};

export class EventBus {
  private subscribers = new Map<string, SubscriberEntry[]>();
  private queue: Queue;
  private worker: Worker;
  private subscriberIdCounter = 0;

  constructor(
    redis: Redis,
    private logger: Logger,
    queueName: string,
  ) {
    this.queue = new Queue(queueName, { connection: redis });

    this.worker = new Worker(
      queueName,
      async (job: Job<EventData>) => this.processJob(job),
      { connection: redis, autorun: false },
    );
  }

  subscribe<T = unknown>(eventName: string, handler: EventSubscriber<T>): () => void {
    const entries = this.subscribers.get(eventName) ?? [];
    const id = String(++this.subscriberIdCounter);

    entries.push({ id, handler: handler as EventSubscriber });
    this.subscribers.set(eventName, entries);

    return () => {
      const current = this.subscribers.get(eventName);
      if (current) {
        this.subscribers.set(
          eventName,
          current.filter((e) => e.id !== id),
        );
      }
    };
  }

  async emit<T = unknown>(
    events: EventData<T> | EventData<T>[],
    options?: EmitOptions,
  ): Promise<void> {
    const eventsArray = Array.isArray(events) ? events : [events];

    const jobs = eventsArray.map((event) => ({
      name: event.name,
      data: event,
      opts: {
        removeOnComplete: true,
        attempts: options?.attempts ?? 1,
        priority: options?.priority ?? EventPriority.DEFAULT,
      },
    }));

    await this.queue.addBulk(jobs);
  }

  async start(): Promise<void> {
    this.worker.run();
    await this.worker.waitUntilReady();
    this.logger.info("EventBus worker started");
  }

  async shutdown(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
  }

  private async processJob(job: Job<EventData>): Promise<void> {
    const event = job.data;
    const { name } = event;

    const nameSubscribers = this.subscribers.get(name) ?? [];
    const wildcardSubscribers = this.subscribers.get("*") ?? [];
    const allSubscribers = [...nameSubscribers, ...wildcardSubscribers];

    if (allSubscribers.length === 0) return;

    const results = await Promise.allSettled(
      allSubscribers.map((entry) => entry.handler(event)),
    );

    const failures = results.filter((r) => r.status === "rejected");

    for (const failure of failures) {
      this.logger.error(
        { err: (failure as PromiseRejectedResult).reason },
        `Subscriber failed for event "${name}"`,
      );
    }

    if (failures.length === allSubscribers.length) {
      throw new Error(`All subscribers failed for event "${name}"`);
    }
  }
}
