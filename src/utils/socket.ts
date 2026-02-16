import type { NextFunction, Request, Response } from "express";

export const protectSocket = (req: Request, res: Response, next: NextFunction) => {
  const realSocket = req.socket;

  // Create a proxy that never returns null
  const socketProxy = new Proxy(realSocket || {}, {
    get(target, prop) {
      // If socket is gone but something tries to read it
      if (!realSocket && prop === "_metrics") {
        return { in: 0, out: 0 }; // Return dummy metrics
      }

      if (!realSocket) {
        // Return safe defaults for common properties
        if (prop === "bytesRead") return 0;
        if (prop === "bytesWritten") return 0;
        return undefined;
      }

      return (target as any)[prop];
    },
    set(target, prop, value) {
      if (realSocket) {
        (target as any)[prop] = value;
      }
      return true;
    },
  });

  // Replace req.socket with our proxy
  Object.defineProperty(req, "socket", {
    get() {
      return socketProxy;
    },
    configurable: true,
    enumerable: true,
  });

  next();
};
