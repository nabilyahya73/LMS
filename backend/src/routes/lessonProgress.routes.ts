import { Router } from "express";
import LessonProgressController from "../controller/lessonProgress.controller.js";
import LessonProgressService from "../service/lessonProgress.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";

const router = Router();
const lessonProgressService = new LessonProgressService();
const lessonProgressController = new LessonProgressController(
  lessonProgressService,
);

router.get(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  lessonProgressController.getAllProgress,
);

router.get(
  "/my/course/:courseId",
  authenticationMiddleware,
  lessonProgressController.getMyCourseProgress,
);

router.get(
  "/enrollment/:enrollmentId",
  authenticationMiddleware,
  lessonProgressController.getProgressByEnrollment,
);

router.get(
  "/:id",
  authenticationMiddleware,
  lessonProgressController.getProgressById,
);

router.post(
  "/",
  authenticationMiddleware,
  lessonProgressController.saveProgress,
);

router.patch(
  "/:id",
  authenticationMiddleware,
  lessonProgressController.updateProgress,
);

router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  lessonProgressController.deleteProgress,
);

export default router;
