import express from "express";
import qs from "qs";
import multer from "multer";
import crypto from "node:crypto";
import path from "node:path";
import { scopePerRequest } from "./middleware/scope-per-request";
import { createExpressLogger } from "./logger";
import container from "./container";

const upload = multer({ storage: multer.memoryStorage() });

export default async function createApp(): Promise<express.Application> {
  const app = express();

  app.disable("x-powered-by");
  app.set("query parser", (str: string) => qs.parse(str));

  const tusServer = container.resolve("tusServer");
  app.all("/uploads", (req, res) => tusServer.handle(req, res));
  app.all("/uploads/*", (req, res) => tusServer.handle(req, res));

  app.use(express.json());
  app.use(createExpressLogger());
  app.use(scopePerRequest(container));

  app.get("/", (req, res) => {
    const env = req.container.resolve("env");
    // console.log(env.LOG_STYLE);
    res.json({ message: "Hello World" });
  });

  app.post("/files", upload.single("file"), async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    const storageService = req.container.resolve("storageService");
    const ext = path.extname(req.file.originalname);
    const key = `${crypto.randomUUID()}${ext}`;

    await storageService.write(key, req.file.buffer, req.file.mimetype);

    res.status(201).json({
      key,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  });

  return app;
}
