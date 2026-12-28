import type { Request, Response, NextFunction } from "express";
import AnnouncementService from "../service/announcement.service.js";
export declare class AnnouncementController {
    private service;
    constructor(service?: AnnouncementService);
    getAllAnnouncements: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createAnnouncement: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default AnnouncementController;
//# sourceMappingURL=annoucement.controller.d.ts.map