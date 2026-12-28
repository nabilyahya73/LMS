export const studentOnlyMiddleware = (req, res, next) => {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({
                success: false,
                message: "Unauthorized user. Please log in.",
            });
            return;
        }
        if (user.role !== "STUDENT") {
            res.status(403).json({
                success: false,
                message: "Access denied. Student privileges required.",
            });
            return;
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
export default studentOnlyMiddleware;
//# sourceMappingURL=studentOnly.js.map