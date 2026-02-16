import { asFunction, type AwilixContainer, Lifetime } from "awilix";

export function loadServices(
  container: AwilixContainer,
  exports: Record<string, unknown>,
): void {
  for (const [name, factory] of Object.entries(exports)) {
    if (typeof factory !== "function") continue;
    container.register(
      name,
      asFunction(factory as (...args: unknown[]) => unknown).setLifetime(
        Lifetime.SINGLETON,
      ),
    );
  }
}
