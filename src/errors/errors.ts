import { createError } from "./create-error.js";

export const NotFoundError = createError<{ resource: string }>(
  "NOT_FOUND",
  404,
  (ext) => `${ext.resource} not found.`,
);

export const ForbiddenError = createError(
  "FORBIDDEN",
  403,
  () => "You don't have permission to access this resource.",
);

export const UnauthorizedError = createError(
  "UNAUTHORIZED",
  401,
  () => "You must be authenticated to access this resource.",
);

export const ValidationError = createError<{ field?: string; reason: string }>(
  "VALIDATION_FAILED",
  400,
  (ext) => (ext.field ? `Validation failed for field "${ext.field}": ${ext.reason}` : `Validation failed: ${ext.reason}`),
);

export const ServiceUnavailableError = createError<{ service: string; reason: string }>(
  "SERVICE_UNAVAILABLE",
  503,
  (ext) => `Service "${ext.service}" is unavailable: ${ext.reason}`,
);

export const MethodNotAllowedError = createError<{ allowed: string[] }>(
  "METHOD_NOT_ALLOWED",
  405,
  (ext) => `Method not allowed. Allowed methods: ${ext.allowed.join(", ")}`,
);
