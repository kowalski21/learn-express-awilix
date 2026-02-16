declare module "pino-http-print" {
  import type { DestinationStream } from "pino";

  interface HttpPrintOptions {
    all?: boolean;
    translateTime?: string;
    relativeUrl?: boolean;
    prettyOptions?: Record<string, unknown>;
  }

  export function httpPrintFactory(
    options?: HttpPrintOptions,
  ): (destination: NodeJS.WritableStream) => DestinationStream;
}
