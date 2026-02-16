import type { SubscriberConfig } from "../event-bus.js";
import type { SubscriberArgs } from "../subscribers.js";

type FileUploadedData = {
  key: string;
  originalName: string;
  size: number;
  mimetype: string;
};

export const config: SubscriberConfig = {
  event: "file.uploaded",
};

export default async function handler({ event, container }: SubscriberArgs<FileUploadedData>) {
  const logger = container.resolve("logger");

  logger.info({ file: event.data }, "File uploaded event received");
}
