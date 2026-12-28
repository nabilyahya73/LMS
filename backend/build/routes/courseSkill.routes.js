import { Router } from "express";
import CourseSkillController from "../controller/courseSkills.controller.js";
const router = Router();
const courseSkillController = new CourseSkillController();
router.get("/", (req, res, next) => courseSkillController.getAllCourseSkills(req, res, next));
router.get("/course/:courseId", (req, res, next) => courseSkillController.getSkillsByCourseId(req, res, next));
router.post("/", (req, res, next) => courseSkillController.addSkillToCourse(req, res, next));
router.patch("/:courseId/:skillId", (req, res, next) => courseSkillController.updateCourseSkillPosition(req, res, next));
router.delete("/:courseId/:skillId", (req, res, next) => courseSkillController.removeSkillFromCourse(req, res, next));
export default router;
//# sourceMappingURL=courseSkill.routes.js.map