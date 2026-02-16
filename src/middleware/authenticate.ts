import type { RequestHandler } from "express";
import { fromNodeHeaders } from "../auth.js";
import type { Auth } from "../auth.js";

export function createAuthenticate(auth: Auth): RequestHandler {
  return async (req, res, next) => {
    const result = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!result) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    req.user = result.user;
    req.session = result.session;
    next();
  };
}
