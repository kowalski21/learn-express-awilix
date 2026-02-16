import express from "express";
import qs from "qs";
import { scopePerRequest } from "./middleware/scope-per-request";
import { createExpressLogger } from "./logger";
import container from "./container";

export default async function createApp(): Promise<express.Application> {
  const app = express();

  app.disable("x-powered-by");
  app.set("query parser", (str: string) => qs.parse(str));

  app.use(express.json());
  app.use(createExpressLogger());
  app.use(scopePerRequest(container));

  app.get("/", (req, res) => {
    const env = req.container.resolve("env");
    // console.log(env.LOG_STYLE);
    res.json({ message: "Hello World" });
  });

  return app;
}
