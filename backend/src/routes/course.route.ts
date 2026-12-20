import { Router } from "express";
import { upload } from "../middleware/multer.js";
import CourseController from "../controller/course.controller.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";

const router = Router();
const courseController = new CourseController();

router.get("/", (req, res, next) =>
  courseController.getAllCourses(req, res, next),
);

router.get("/slug/:slug", (req, res, next) =>
  courseController.getCourseBySlug(req, res, next),
);

router.get("/:id", (req, res, next) =>
  courseController.getCourseById(req, res, next),
);

router.post(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  upload.single("thumbnail"),
  (req, res, next) => courseController.createCourse(req, res, next),
);

router.patch(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  upload.single("thumbnail"),
  (req, res, next) => courseController.updateCourse(req, res, next),
);

router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  (req, res, next) => courseController.deleteCourse(req, res, next),
);

export default router;
