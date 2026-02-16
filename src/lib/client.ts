import * as clients from "@restatedev/restate-sdk-clients";
export const restateClient = clients.connect({ url: "http://localhost:8080" });
