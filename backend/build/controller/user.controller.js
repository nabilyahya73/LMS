import { asyncHandler } from "../utils/asyncHandler.js";
const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};
class UserController {
    userService;
    constructor(userService) {
        this.userService = userService;
    }
    login = asyncHandler(async (req, res) => {
        const { email, password } = req.body ?? {};
        const result = await this.userService.login({ email, password });
        res.cookie("token", result.token, {
            ...COOKIE_OPTIONS,
            maxAge: 72 * 60 * 60 * 1000,
        });
        res.status(200).json({
            success: true,
            message: "Login successful",
            data: { user: result.user },
        });
    });
    logout = asyncHandler(async (_req, res) => {
        res.clearCookie("token", COOKIE_OPTIONS);
        res.status(200).json({
            success: true,
            message: "Logout successful",
        });
    });
    forgotPassword = asyncHandler(async (req, res) => {
        const { email } = req.body ?? {};
        const result = await this.userService.forgotPassword({ email });
        res.status(200).json({
            success: true,
            message: "If an account with that email exists, a 6-digit reset code has been sent (valid for 3 minutes).",
            data: result,
        });
    });
    resendResetCode = asyncHandler(async (req, res) => {
        const { email } = req.body ?? {};
        const result = await this.userService.resendResetCode({ email });
        res.status(200).json({
            success: true,
            message: "A new 6-digit verification code has been sent (valid for 3 minutes).",
            data: result,
        });
    });
    verifyResetCode = asyncHandler(async (req, res) => {
        const { email, code } = req.body ?? {};
        const result = await this.userService.verifyResetCode({ email, code });
        res.status(200).json({
            success: true,
            message: "Verification code is valid.",
            data: result,
        });
    });
    resetPassword = asyncHandler(async (req, res) => {
        const { email, code, newPassword } = req.body ?? {};
        await this.userService.resetPassword({ email, code, newPassword });
        res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now log in.",
        });
    });
    getProfile = asyncHandler(async (req, res) => {
        const user = req.user;
        if (!user) {
            res
                .status(401)
                .json({ success: false, message: "Unauthorized. Please log in." });
            return;
        }
        res.status(200).json({
            success: true,
            message: "Profile retrieved successfully",
            data: { user },
        });
    });
    getAllUsers = asyncHandler(async (_req, res) => {
        const users = await this.userService.getAllUsers();
        res
            .status(200)
            .json({ success: true, count: users.length, data: { users } });
    });
    getUserById = asyncHandler(async (req, res) => {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            res
                .status(400)
                .json({ success: false, message: "Invalid or missing ID parameter" });
            return;
        }
        const user = await this.userService.getUserById(id);
        res.status(200).json({ success: true, data: { user } });
    });
    createStudent = asyncHandler(async (req, res) => {
        const student = await this.userService.createStudent(req.body);
        res.status(201).json({
            success: true,
            message: "Student created successfully",
            data: { user: student },
        });
    });
    updateUser = asyncHandler(async (req, res) => {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            res
                .status(400)
                .json({ success: false, message: "Invalid or missing ID parameter" });
            return;
        }
        const user = await this.userService.updateUser(id, req.body);
        res.status(200).json({
            success: true,
            message: "User updated successfully",
            data: { user },
        });
    });
    deleteUser = asyncHandler(async (req, res) => {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            res
                .status(400)
                .json({ success: false, message: "Invalid or missing ID parameter" });
            return;
        }
        await this.userService.deleteUser(id);
        res
            .status(200)
            .json({ success: true, message: "User deleted successfully" });
    });
}
export default UserController;
//# sourceMappingURL=user.controller.js.map