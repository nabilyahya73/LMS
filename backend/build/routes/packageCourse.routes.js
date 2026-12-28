import { Router } from "express";
import PackageCourseService from "../service/packageCourse.service.js";
import PackageCourseController from "../controller/packageCourse.controller.js";
// import { authenticate, authorize } from "../middleware/auth.middleware.js";
const router = Router();
const packageCourseService = new PackageCourseService();
const packageCourseController = new PackageCourseController(packageCourseService);
// List all courses inside a package
router.get("/:packageId/courses", packageCourseController.getCoursesInPackage);
// Add a single course to a package
router.post("/:packageId/courses", packageCourseController.addCourseToPackage);
// Replace/reorder all courses in a package at once (ideal for Admin multi-select UI)
router.put("/:packageId/courses", packageCourseController.syncPackageCourses);
// Update one course's display order inside a package
router.patch("/:packageId/courses/:courseId", packageCourseController.updateCoursePosition);
// Remove a single course from a package
router.delete("/:packageId/courses/:courseId", packageCourseController.removeCourseFromPackage);
export default router;
//# sourceMappingURL=packageCourse.routes.js.map