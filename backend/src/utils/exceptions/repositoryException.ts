export class RepositoryException extends Error {
  public statusCode: number;
  public originalError?: any;

  constructor(message: string, statusCode: number = 500, originalError?: any) {
    super(message);
    this.name = "RepositoryException";
    this.statusCode = statusCode;
    this.originalError = originalError;

    // Maintains proper stack trace for where error was thrown (Node.js/V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default RepositoryException;
