import jwt from "jsonwebtoken";
import RepositoryFactory from "../repository/RepositoryFactory.js";
const jwtSecret = process.env.JWT_SECRET;
export default async function authenticationMiddleware(req, res, next) {
    try {
        if (!jwtSecret) {
            res
                .status(500)
                .json({ success: false, message: "JWT_SECRET is not configured." });
            return;
        }
        const token = req.cookies?.token ||
            req.headers.authorization?.replace(/^Bearer\s+/i, "");
        if (!token) {
            res
                .status(401)
                .json({ success: false, message: "Unauthorized. Please log in." });
            return;
        }
        const decoded = jwt.verify(token, jwtSecret);
        const userId = decoded.sub ?? decoded.id;
        if (!userId) {
            res
                .status(401)
                .json({ success: false, message: "Invalid token payload." });
            return;
        }
        const dbUser = await RepositoryFactory.create("user").findById(userId);
        if (!dbUser || !dbUser.is_active) {
            res
                .status(401)
                .json({ success: false, message: "User not found or inactive." });
            return;
        }
        const { password_hash: _passwordHash, ...safeUser } = dbUser;
        req.user = safeUser;
        next();
    }
    catch {
        res
            .status(401)
            .json({ success: false, message: "Invalid or expired token." });
    }
}
//# sourceMappingURL=authentication.js.map