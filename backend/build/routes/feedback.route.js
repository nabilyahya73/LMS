import { Router } from "express";
import FeedbackController from "../controller/feedback.controller.js";
import FeedbackService from "../service/feedback.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
const router = Router();
const feedbackService = new FeedbackService();
const feedbackController = new FeedbackController(feedbackService);
// GET: Fetch all feedback records (Authenticated users)
router.get("/", authenticationMiddleware, feedbackController.getAllFeedback);
// GET: Fetch feedback record by ID (Authenticated users)
router.get("/:id", authenticationMiddleware, feedbackController.getFeedbackById);
// POST: Submit new course feedback/review (Student)
router.post("/", authenticationMiddleware, feedbackController.createFeedback);
// PUT: Update existing feedback (Student owner or Admin)
router.put("/:id", authenticationMiddleware, feedbackController.updateFeedback);
// DELETE: Remove feedback (Student owner or Admin)
router.delete("/:id", authenticationMiddleware, feedbackController.deleteFeedback);
export default router;
//# sourceMappingURL=feedback.route.js.map