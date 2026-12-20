import type { Request, Response, NextFunction } from "express";
import "multer";
import CourseService from "../service/course.service.js";
import type {
  ICreateCourse,
  IUpdateCourse,
} from "../repository/interfaces/ICourse.js";

export class CourseController {
  private courseService: CourseService;

  constructor(courseService: CourseService = new CourseService()) {
    this.courseService = courseService;
  }

  async getAllCourses(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const courses = await this.courseService.getAllCourses();
      res.status(200).json({ success: true, data: courses });
    } catch (error) {
      next(error);
    }
  }

  async getCourseById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course ID" });
        return;
      }

      const course = await this.courseService.getCourseById(id);
      res.status(200).json({ success: true, data: course });
    } catch (error) {
      next(error);
    }
  }

  async getCourseBySlug(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { slug } = req.params;
      if (!slug || typeof slug !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course slug" });
        return;
      }

      const course = await this.courseService.getCourseBySlug(slug);
      res.status(200).json({ success: true, data: course });
    } catch (error) {
      next(error);
    }
  }

  async createCourse(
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

      const course = await this.courseService.createCourse(
        req.body as ICreateCourse,
        file,
      );
      res.status(201).json({
        success: true,
        message: "Course created successfully",
        data: course,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCourse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course ID" });
        return;
      }

      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;

      const course = await this.courseService.updateCourse(
        id,
        req.body as IUpdateCourse,
        file,
      );
      res.status(200).json({
        success: true,
        message: "Course updated successfully",
        data: course,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCourse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course ID" });
        return;
      }

      await this.courseService.deleteCourse(id);
      res.status(200).json({
        success: true,
        message: "Course deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default CourseController;
