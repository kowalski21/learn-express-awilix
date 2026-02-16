import { test } from "@japa/runner";
import {
  AppError,
  isAppError,
  createError,
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from "@/errors/index";
import { errorHandler } from "@/middleware/error-handler";
import container from "@/container";

test.group("createError", () => {
  test("produces a class with correct status, code, and message", ({ assert }) => {
    const err = new NotFoundError({ resource: "User" });

    assert.instanceOf(err, AppError);
    assert.instanceOf(err, Error);
    assert.equal(err.status, 404);
    assert.equal(err.code, "NOT_FOUND");
    assert.equal(err.message, "User not found.");
    assert.deepEqual(err.extensions, { resource: "User" });
  });

  test("works with no extensions", ({ assert }) => {
    const err = new ForbiddenError();

    assert.equal(err.status, 403);
    assert.equal(err.code, "FORBIDDEN");
    assert.equal(err.message, "You don't have permission to access this resource.");
  });

  test("ValidationError includes field in message when provided", ({ assert }) => {
    const err = new ValidationError({ field: "email", reason: "must be a valid email" });

    assert.equal(err.status, 400);
    assert.equal(err.code, "VALIDATION_FAILED");
    assert.equal(err.message, 'Validation failed for field "email": must be a valid email');
  });

  test("custom error via createError", ({ assert }) => {
    const CustomError = createError<{ detail: string }>(
      "CUSTOM",
      422,
      (ext: { detail: string }) => `Custom: ${ext.detail}`,
    );
    const err = new CustomError({ detail: "something went wrong" });

    assert.instanceOf(err, AppError);
    assert.equal(err.status, 422);
    assert.equal(err.code, "CUSTOM");
    assert.equal(err.message, "Custom: something went wrong");
  });
});

test.group("isAppError", () => {
  test("returns true for AppError instances", ({ assert }) => {
    assert.isTrue(isAppError(new NotFoundError({ resource: "Item" })));
    assert.isTrue(isAppError(new ForbiddenError()));
  });

  test("returns false for plain Errors and non-errors", ({ assert }) => {
    assert.isFalse(isAppError(new Error("plain")));
    assert.isFalse(isAppError("string"));
    assert.isFalse(isAppError(null));
  });
});

test.group("error handler middleware", () => {
  function callHandler(err: unknown) {
    let responseStatus = 0;
    let responseBody: unknown = null;

    const req = { container } as any;
    const res = {
      status(code: number) {
        responseStatus = code;
        return res;
      },
      json(body: unknown) {
        responseBody = body;
        return res;
      },
    } as any;
    const next = () => {};

    errorHandler(err, req, res, next);

    return { status: responseStatus, body: responseBody as any };
  }

  test("returns structured JSON for known errors", ({ assert }) => {
    const { status, body } = callHandler(new NotFoundError({ resource: "User" }));

    assert.equal(status, 404);
    assert.equal(body.errors[0].message, "User not found.");
    assert.equal(body.errors[0].extensions.code, "NOT_FOUND");
    assert.equal(body.errors[0].extensions.resource, "User");
  });

  test("returns 500 with generic message for unknown errors", ({ assert }) => {
    const { status, body } = callHandler(new Error("something broke"));

    assert.equal(status, 500);
    assert.equal(body.errors[0].message, "An unexpected error occurred.");
    assert.equal(body.errors[0].extensions.code, "INTERNAL_SERVER_ERROR");
  });

  test("development mode includes stack trace", ({ assert }) => {
    const { body } = callHandler(new NotFoundError({ resource: "User" }));

    assert.property(body.errors[0].extensions, "stack");
  });

  test("handles array of errors", ({ assert }) => {
    const { body } = callHandler([
      new NotFoundError({ resource: "User" }),
      new ValidationError({ field: "name", reason: "is required" }),
    ]);

    assert.lengthOf(body.errors, 2);
    assert.equal(body.errors[0].extensions.code, "NOT_FOUND");
    assert.equal(body.errors[1].extensions.code, "VALIDATION_FAILED");
  });
});
