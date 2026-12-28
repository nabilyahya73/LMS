export class RepositoryException extends Error {
    statusCode;
    originalError;
    constructor(message, statusCode = 500, originalError) {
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
//# sourceMappingURL=repositoryException.js.map