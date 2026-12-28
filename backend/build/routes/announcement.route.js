import { Router } from "express";
import AnnouncementController from "../controller/annoucement.controller.js";
import AnnouncementService from "../service/announcement.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";
const router = Router();
const controller = new AnnouncementController(new AnnouncementService());
// GET: Fetch all announcements (Authenticated users)
router.get("/", authenticationMiddleware, controller.getAllAnnouncements);
// POST: Create announcement & trigger SMTP broadcast (Admin only)
router.post("/", authenticationMiddleware, adminOnlyMiddleware, controller.createAnnouncement);
export default router;
//# sourceMappingURL=announcement.route.js.map