export default class ServiceException extends Error {
  public readonly statusCode: number;
  public readonly originalError?: unknown;

  constructor(
    message: string,
    statusCode: number = 500,
    originalError?: unknown,
  ) {
    super(message);

    this.name = "ServiceException";
    this.statusCode = statusCode;
    this.originalError = originalError;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
