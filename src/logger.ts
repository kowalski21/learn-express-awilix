import { type Logger, type LoggerOptions, pino } from "pino";
import { type Options as PinoHttpOptions, pinoHttp } from "pino-http";
import { httpPrintFactory } from "pino-http-print";
import { build as pinoPretty } from "pino-pretty";
import type { RequestHandler } from "express";
import { useEnv } from "./env.js";

let _logger: Logger | undefined;

export function useLogger(): Logger {
  if (_logger) return _logger;
  _logger = createLogger();
  return _logger;
}

function createLogger(): Logger {
  const env = useEnv();
  const pretty = env.LOG_STYLE === "pretty";

  const options: LoggerOptions = {
    level: env.LOG_LEVEL,
    redact: {
      paths: ["req.headers.authorization", "req.headers.cookie"],
      censor: "[REDACTED]",
    },
  };

  if (pretty) {
    return pino(
      options,
      pinoPretty({ ignore: "hostname,pid", sync: true }),
    );
  }

  return pino(options);
}

export function createExpressLogger(): RequestHandler {
  const env = useEnv();
  const pretty = env.LOG_STYLE === "pretty";

  const options: LoggerOptions = {
    level: env.LOG_LEVEL,
    redact: {
      paths: ["req.headers.authorization", "req.headers.cookie"],
      censor: "[REDACTED]",
    },
  };

  const httpOptions: PinoHttpOptions = {
    logger: pretty
      ? pino(
          options,
          httpPrintFactory({
            all: true,
            translateTime: "SYS:HH:MM:ss",
            relativeUrl: true,
            prettyOptions: { ignore: "hostname,pid", sync: true },
          })(process.stdout),
        )
      : pino(options),
  };

  return pinoHttp(httpOptions) as RequestHandler;
}
