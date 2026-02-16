import { configure, processCLIArgs, run } from "@japa/runner";
import { assert } from "@japa/assert";
import { apiClient } from "@japa/api-client";
import createApp from "@/app";

processCLIArgs(process.argv.splice(2));

async function startTests() {
  const app = await createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  configure({
    files: ["tests/**/*.spec.ts"],
    plugins: [
      assert(),
      apiClient({
        baseURL: `http://localhost:${port}`,
      }),
    ],
    teardown: [
      async () => {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      },
    ],
  });

  run();
}

startTests();
