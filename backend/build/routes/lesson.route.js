import { Router } from "express";
import { upload } from "../middleware/multer.js";
import LessonController from "../controller/lesson.controller.js";
const router = Router();
const lessonController = new LessonController();
router.get("/", (req, res, next) => lessonController.getAllLessons(req, res, next));
router.get("/course/:courseId", (req, res, next) => lessonController.getLessonsByCourseId(req, res, next));
router.get("/:id", (req, res, next) => lessonController.getLessonById(req, res, next));
router.post("/", upload.single("video"), (req, res, next) => lessonController.createLesson(req, res, next));
router.patch("/:id", upload.single("video"), (req, res, next) => lessonController.updateLesson(req, res, next));
router.delete("/:id", (req, res, next) => lessonController.deleteLesson(req, res, next));
export default router;
//# sourceMappingURL=lesson.route.js.map