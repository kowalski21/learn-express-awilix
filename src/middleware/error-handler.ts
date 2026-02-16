import type { ErrorRequestHandler } from "express";
import { isAppError } from "../errors/index.js";

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const env = req.container.resolve("env");
  const logger = req.container.resolve("logger");

  const errors = Array.isArray(err) ? err : [err];
  let status = 500;

  const payload = errors.map((error) => {
    if (isAppError(error)) {
      logger.debug(error, error.message);
      status = error.status;

      return {
        message: error.message,
        extensions: {
          code: error.code,
          ...error.extensions,
          ...(env.NODE_ENV === "development" && { stack: error.stack }),
        },
      };
    }

    logger.error(error, "An unexpected error occurred");
    status = 500;

    return {
      message: "An unexpected error occurred.",
      extensions: {
        code: "INTERNAL_SERVER_ERROR",
        ...(env.NODE_ENV === "development" && { stack: error instanceof Error ? error.stack : undefined }),
      },
    };
  });

  res.status(status).json({ errors: payload });
};
