import { Router } from "express";
import EnrollmentRequestController from "../controller/enrollmentRequest.controller.js";
import EnrollmentRequestService from "../service/enrollmentRequest.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";
const router = Router();
const controller = new EnrollmentRequestController(new EnrollmentRequestService());
// Public: Student submits full_name, email, password, and course_id or package_id
router.post("/", controller.create);
// Admin: View all (or ?status=PENDING) enrollment requests
router.get("/", authenticationMiddleware, adminOnlyMiddleware, controller.getAll);
// Admin: Approve request (creates/finds STUDENT user + activates course/package enrollments)
router.post("/:id/approve", authenticationMiddleware, adminOnlyMiddleware, controller.approve);
// Admin: Reject request
router.post("/:id/reject", authenticationMiddleware, adminOnlyMiddleware, controller.reject);
export default router;
//# sourceMappingURL=enrollmentRequest.routes.js.map