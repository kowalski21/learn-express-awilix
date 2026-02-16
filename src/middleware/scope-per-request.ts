import type { AwilixContainer } from "awilix";
import type { RequestHandler } from "express";

export function scopePerRequest(container: AwilixContainer): RequestHandler {
  return (req, _res, next) => {
    req.container = container.createScope();
    next();
  };
}
