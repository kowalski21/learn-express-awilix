import { test } from "@japa/runner";
import { createContainer, InjectionMode } from "awilix";
import { loadServices } from "@/lib/service-loader";

test.group("loadServices", () => {
  test("registers exported functions as singletons", ({ assert }) => {
    const container = createContainer({ injectionMode: InjectionMode.PROXY });
    const exports = {
      greet: () => "hello",
    };

    loadServices(container, exports);

    assert.isTrue(container.hasRegistration("greet"));
    assert.equal(container.resolve("greet"), "hello");
  });

  test("skips non-function exports", ({ assert }) => {
    const container = createContainer({ injectionMode: InjectionMode.PROXY });
    const exports = {
      version: "1.0.0",
      count: 42,
      greet: () => "hello",
    };

    loadServices(container, exports);

    assert.isFalse(container.hasRegistration("version"));
    assert.isFalse(container.hasRegistration("count"));
    assert.isTrue(container.hasRegistration("greet"));
  });

  test("factories receive the cradle proxy for lazy resolution", ({ assert }) => {
    const container = createContainer({ injectionMode: InjectionMode.PROXY });

    const exports = {
      greeting: ({ name }: { name: string }) => `hello ${name}`,
    };

    loadServices(container, exports);

    // Register the dependency after loadServices — works because proxy resolves lazily
    container.register("name", { resolve: () => "world" } as never);

    assert.equal(container.resolve("greeting"), "hello world");
  });

  test("returns singleton instances", ({ assert }) => {
    const container = createContainer({ injectionMode: InjectionMode.PROXY });
    let callCount = 0;

    const exports = {
      counter: () => {
        callCount++;
        return { count: callCount };
      },
    };

    loadServices(container, exports);

    const first = container.resolve("counter");
    const second = container.resolve("counter");

    assert.strictEqual(first, second);
    assert.equal(callCount, 1);
  });

  test("handles empty exports", ({ assert }) => {
    const container = createContainer({ injectionMode: InjectionMode.PROXY });
    loadServices(container, {});
    assert.deepEqual(container.registrations, {});
  });
});
