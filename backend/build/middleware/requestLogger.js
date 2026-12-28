import logger from "../utils/logger.js";
const requestLogger = (req, res, next) => {
    res.on("finish", () => {
        const statusCode = res.statusCode;
        const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
        logger.log({
            level,
            message: `${req.method} ${req.originalUrl} ${statusCode}`,
            timestamp: new Date().toISOString(),
        });
    });
    next();
};
export default requestLogger;
//# sourceMappingURL=requestLogger.js.map