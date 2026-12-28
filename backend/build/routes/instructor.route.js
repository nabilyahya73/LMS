import { Router } from "express";
import InstructorController from "../controller/instructor.controller.js";
import InstructorService from "../service/instructor.service.js";
import { upload } from "../middleware/multer.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";
const router = Router();
const instructorService = new InstructorService();
const instructorController = new InstructorController(instructorService);
router.get("/", instructorController.getAllInstructors);
router.get("/:id", instructorController.getInstructorById);
router.post("/", upload.single("profile_image"), instructorController.createInstructor);
router.patch("/:id", authenticationMiddleware, adminOnlyMiddleware, upload.single("profile_image"), instructorController.updateInstructor);
router.delete("/:id", authenticationMiddleware, adminOnlyMiddleware, instructorController.deleteInstructor);
export default router;
//# sourceMappingURL=instructor.route.js.map