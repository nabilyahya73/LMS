import type { Request, Response, NextFunction } from "express";
import LessonService from "../service/lesson.service.js";
import type {
  ICreateLesson,
  IUpdateLesson,
} from "../repository/interfaces/ILesson.js";

export class LessonController {
  private lessonService: LessonService;

  constructor(lessonService: LessonService = new LessonService()) {
    this.lessonService = lessonService;
  }

  async getAllLessons(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const lessons = await this.lessonService.getAllLessons();
      res.status(200).json({ success: true, data: lessons });
    } catch (error) {
      next(error);
    }
  }

  async getLessonsByCourseId(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { courseId } = req.params;
      if (!courseId || typeof courseId !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course ID" });
        return;
      }

      const lessons = await this.lessonService.getLessonsByCourseId(courseId);
      res.status(200).json({ success: true, data: lessons });
    } catch (error) {
      next(error);
    }
  }

  async getLessonById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing lesson ID" });
        return;
      }

      const lesson = await this.lessonService.getLessonById(id);
      res.status(200).json({ success: true, data: lesson });
    } catch (error) {
      next(error);
    }
  }

  async createLesson(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;

      const lesson = await this.lessonService.createLesson(
        req.body as ICreateLesson,
        file,
      );
      res.status(201).json({
        success: true,
        message: "Lesson created successfully",
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateLesson(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing lesson ID" });
        return;
      }

      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;

      const lesson = await this.lessonService.updateLesson(
        id,
        req.body as IUpdateLesson,
        file,
      );
      res.status(200).json({
        success: true,
        message: "Lesson updated successfully",
        data: lesson,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteLesson(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing lesson ID" });
        return;
      }

      await this.lessonService.deleteLesson(id);
      res.status(200).json({
        success: true,
        message: "Lesson deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default LessonController;
