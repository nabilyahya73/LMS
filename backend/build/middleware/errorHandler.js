export const errorHandler = (err, _req, res, _next) => {
    const statusCode = typeof err.statusCode === "number"
        ? err.statusCode
        : typeof err.status === "number"
            ? err.status
            : 500;
    // Only log full stack trace for real 500 server errors
    if (statusCode >= 500) {
        console.error(err);
    }
    const message = err.message ||
        (statusCode === 500 ? "Internal server error" : "Request failed");
    res.status(statusCode).json({
        success: false,
        message,
    });
};
//# sourceMappingURL=errorHandler.js.map