import { Router } from "express";
import CourseInstructorController from "../controller/courseInstructor.controller.js";
import CourseInstructorService from "../service/courseInstructor.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";
const router = Router();
const controller = new CourseInstructorController(new CourseInstructorService());
router.get("/", controller.getAllAssignments);
router.post("/", authenticationMiddleware, adminOnlyMiddleware, controller.assignInstructor);
router.delete("/:course_id/:instructor_id", authenticationMiddleware, adminOnlyMiddleware, controller.removeAssignment);
export default router;
//# sourceMappingURL=courseInstructor.route.js.map