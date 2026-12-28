import AnnouncementService from "../service/announcement.service.js";
export class AnnouncementController {
    service;
    constructor(service = new AnnouncementService()) {
        this.service = service;
    }
    getAllAnnouncements = async (req, res, next) => {
        try {
            const announcements = await this.service.getAllAnnouncements();
            res.status(200).json({
                success: true,
                count: announcements.length,
                data: announcements,
            });
        }
        catch (error) {
            next(error);
        }
    };
    createAnnouncement = async (req, res, next) => {
        try {
            const userId = req.user?.id; // Extracted from your JWT auth middleware
            if (!userId) {
                res.status(401).json({ success: false, message: "Unauthorized user" });
                return;
            }
            const announcement = await this.service.createAnnouncement(userId, req.body);
            res.status(201).json({
                success: true,
                message: "Announcement created successfully and email broadcast dispatched to all active students",
                data: announcement,
            });
        }
        catch (error) {
            next(error);
        }
    };
}
export default AnnouncementController;
//# sourceMappingURL=annoucement.controller.js.map