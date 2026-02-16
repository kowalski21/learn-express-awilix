import * as restate from "@restatedev/restate-sdk";
import { checkoutWorkflow } from "@/workflows/checkout.js";
import type { Express, RequestHandler } from "express";
import type { AwilixContainer } from "awilix";
import type { Cradle } from "@/container.js";
import { protectSocket } from "@/utils/socket.js";

type RouterSetup = {
  app: Express;
  container: AwilixContainer<Cradle>;
  basePath: `/api/${string}`;
};

export const setupRestateRouter = ({ app, container, basePath }: RouterSetup) => {
  const workflow = checkoutWorkflow(container);

  app.use(
    basePath,
    protectSocket,
    restate.createEndpointHandler({
      services: [workflow],
      defaultServiceOptions: {
        journalRetention: { minutes: 5 },
      },
    }) as unknown as RequestHandler,
  );
};
