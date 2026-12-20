import { Router } from "express";
import EnrollmentController from "../controller/enrollment.controller.js";
import EnrollmentService from "../service/enrollment.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";

const router = Router();
const enrollmentService = new EnrollmentService();
const enrollmentController = new EnrollmentController(enrollmentService);

// MUST be placed before router.get("/:id", ...)
router.get(
  "/my",
  authenticationMiddleware,
  enrollmentController.getMyEnrollments,
);

router.get(
  "/",
  authenticationMiddleware,
  enrollmentController.getAllEnrollments,
);

router.get(
  "/:id",
  authenticationMiddleware,
  enrollmentController.getEnrollmentById,
);

router.post("/", enrollmentController.createEnrollment);

router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  enrollmentController.deleteEnrollment,
);

export default router;
