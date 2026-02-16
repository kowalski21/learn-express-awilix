export class AppError extends Error {
  status: number;
  code: string;
  extensions: Record<string, unknown>;

  constructor(message: string, status: number, code: string, extensions: Record<string, unknown> = {}) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.extensions = extensions;
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

export function createError<TExtensions extends Record<string, unknown> = Record<string, never>>(
  code: string,
  status: number,
  messageConstructor: (extensions: TExtensions) => string,
) {
  return class extends AppError {
    constructor(extensions: TExtensions = {} as TExtensions) {
      super(messageConstructor(extensions), status, code, extensions);
    }
  };
}
