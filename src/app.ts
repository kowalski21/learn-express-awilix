import express from "express";
import qs from "qs";
import multer from "multer";
import crypto from "node:crypto";
import path from "node:path";
import { createAuthHandler } from "./auth.js";
import { scopePerRequest } from "./middleware/scope-per-request.js";
import { createAuthenticate } from "./middleware/authenticate.js";
import { errorHandler } from "./middleware/error-handler.js";
import { asyncHandler } from "./utils/async-handler.js";
import { createExpressLogger } from "./logger.js";
import container, { setupContainer } from "./container.js";
import { setupRestateRouter } from "./routers/restate.js";

import { restateClient } from "./lib/client.js";
import { CheckoutWorkflow } from "./workflows/checkout.js";
const upload = multer({ storage: multer.memoryStorage() });

export default async function createApp(): Promise<express.Application> {
  setupContainer();

  const app = express();

  app.disable("x-powered-by");
  app.set("query parser", (str: string) => qs.parse(str));

  const tusServer = container.resolve("tusServer");
  app.all("/uploads", (req, res) => tusServer.handle(req, res));
  app.all("/uploads/*", (req, res) => tusServer.handle(req, res));

  const auth = container.resolve("auth");
  app.all("/api/auth/*", createAuthHandler(auth));

  app.use(express.json());
  app.use(createExpressLogger());
  app.use(scopePerRequest(container));

  setupRestateRouter({ app, basePath: "/api/restate", container });

  const authenticate = createAuthenticate(auth);

  app.get("/", asyncHandler(async (req, res) => {
    const env = req.container.resolve("env");
    // console.log(env.LOG_STYLE);
    const result = await restateClient.serviceClient<CheckoutWorkflow>({ name: "CheckoutWorkflow" }).run({
      userId: "kowalski21",
      items: [
        {
          quantity: 4,
          productId: "lxh897xhey",
        },
      ],
      amount: 500,
    });

    // const eventBus = req.container.resolve("eventBus");

    // eventBus.emit({ name: "test.event", data: { username: "devops", version: "v1" } });
    res.json({ message: "Hello World", result });
  }));

  app.get("/api/me", authenticate, (req, res) => {
    res.json({ user: req.user });
  });

  app.post("/files", upload.single("file"), asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    const storageService = req.container.resolve("storageService");
    const ext = path.extname(req.file.originalname);
    const key = `${crypto.randomUUID()}${ext}`;

    await storageService.write(key, req.file.buffer, req.file.mimetype);

    const eventBus = req.container.resolve("eventBus");
    await eventBus.emit({
      name: "file.uploaded",
      data: { key, originalName: req.file.originalname, size: req.file.size, mimetype: req.file.mimetype },
    });

    res.status(201).json({
      key,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  }));

  app.use(errorHandler);

  return app;
}
