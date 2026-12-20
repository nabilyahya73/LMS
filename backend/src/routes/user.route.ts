import { Router } from "express";
import UserController from "../controller/user.controller.js";
import UserService from "../service/user.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";

const router = Router();
const userController = new UserController(new UserService());

// POST /api/users/login
router.post("/login", userController.login);

// POST /api/users/logout
router.post("/logout", userController.logout);

// --- FORGOT PASSWORD & RESET CODE ROUTES ---
// POST /api/users/forgot-password
router.post("/forgot-password", userController.forgotPassword);

// POST /api/users/resend-reset-code
router.post("/resend-reset-code", userController.resendResetCode);

// POST /api/users/verify-reset-code
router.post("/verify-reset-code", userController.verifyResetCode);

// POST /api/users/reset-password
router.post("/reset-password", userController.resetPassword);

// GET /api/users/me
router.get("/me", authenticationMiddleware, userController.getProfile);

// --- STUDENT MANAGEMENT ROUTES ---
router.get(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  userController.getAllUsers,
);
router.get("/:id", authenticationMiddleware, userController.getUserById);

// POST /api/users — Frontend sends name, email, password ONLY. Server assigns role: 'STUDENT'.
router.post(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  userController.createStudent,
);

router.patch(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  userController.updateUser,
);
router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  userController.deleteUser,
);

export default router;
