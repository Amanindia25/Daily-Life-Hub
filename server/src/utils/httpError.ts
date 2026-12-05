/** An error with an HTTP status; the error handler sends it to the client. */
export class HttpError extends Error {
  readonly status: number;
  readonly details: string[] | undefined;

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: string[]) => new HttpError(400, message, details);
export const notFound = (message = 'Not found') => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
export const unauthorized = (message = 'Sign in required') => new HttpError(401, message);
