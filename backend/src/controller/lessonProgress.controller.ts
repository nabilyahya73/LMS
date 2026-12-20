import type { Request, Response, NextFunction } from "express";
import LessonProgressService from "../service/lessonProgress.service.js";

export class LessonProgressController {
  constructor(private readonly lessonProgressService: LessonProgressService) {}

  getAllProgress = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const records = await this.lessonProgressService.getAllProgress();
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  };

  getProgressById = async (
    req: Request<{ id: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const record = await this.lessonProgressService.getProgressById(
        req.params.id,
      );
      res.status(200).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  };

  getProgressByEnrollment = async (
    req: Request<{ enrollmentId: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const records = await this.lessonProgressService.getProgressByEnrollment(
        req.params.enrollmentId,
      );
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  };

  getMyCourseProgress = async (
    req: Request<{ courseId: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const studentId = (req as any).user?.id;
      const records = await this.lessonProgressService.getStudentCourseProgress(
        studentId,
        req.params.courseId,
      );
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  };

  saveProgress = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const studentId = (req as any).user?.id;
      const progress = await this.lessonProgressService.saveProgress(
        studentId,
        req.body,
      );
      res.status(200).json({ success: true, data: progress });
    } catch (error) {
      next(error);
    }
  };

  updateProgress = async (
    req: Request<{ id: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const progress = await this.lessonProgressService.updateProgress(
        req.params.id,
        req.body,
      );
      res.status(200).json({ success: true, data: progress });
    } catch (error) {
      next(error);
    }
  };

  deleteProgress = async (
    req: Request<{ id: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      await this.lessonProgressService.deleteProgress(req.params.id);
      res
        .status(200)
        .json({ success: true, message: "Lesson progress deleted." });
    } catch (error) {
      next(error);
    }
  };
}

export default LessonProgressController;
