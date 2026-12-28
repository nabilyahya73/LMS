export default class ServiceException extends Error {
    statusCode;
    originalError;
    constructor(message, statusCode = 500, originalError) {
        super(message);
        this.name = "ServiceException";
        this.statusCode = statusCode;
        this.originalError = originalError;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
//# sourceMappingURL=serviceException.js.map