import type { Request, Response, NextFunction } from "express";
import AnnouncementService from "../service/announcement.service.js";
import type { ICreateAnnouncementDto } from "../repository/interfaces/IAnnouncement.js";

export class AnnouncementController {
  constructor(
    private service: AnnouncementService = new AnnouncementService(),
  ) {}

  public getAllAnnouncements = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const announcements = await this.service.getAllAnnouncements();
      res.status(200).json({
        success: true,
        count: announcements.length,
        data: announcements,
      });
    } catch (error) {
      next(error);
    }
  };

  public createAnnouncement = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user?.id; // Extracted from your JWT auth middleware
      if (!userId) {
        res.status(401).json({ success: false, message: "Unauthorized user" });
        return;
      }

      const announcement = await this.service.createAnnouncement(
        userId,
        req.body as ICreateAnnouncementDto,
      );
      res.status(201).json({
        success: true,
        message:
          "Announcement created successfully and email broadcast dispatched to all active students",
        data: announcement,
      });
    } catch (error) {
      next(error);
    }
  };
}

export default AnnouncementController;
