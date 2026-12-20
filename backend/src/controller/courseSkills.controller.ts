import type { Request, Response, NextFunction } from "express";
import CourseSkillService from "../service/courseSkill.service.js";
import type {
  ICreateCourseSkill,
  IUpdateCourseSkill,
} from "../repository/interfaces/ICourseSkill.js";

export class CourseSkillController {
  private courseSkillService: CourseSkillService;

  constructor(
    courseSkillService: CourseSkillService = new CourseSkillService(),
  ) {
    this.courseSkillService = courseSkillService;
  }

  async getAllCourseSkills(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const items = await this.courseSkillService.getAllCourseSkills();
      res.status(200).json({ success: true, data: items });
    } catch (error) {
      next(error);
    }
  }

  async getSkillsByCourseId(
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

      const items = await this.courseSkillService.getSkillsByCourseId(courseId);
      res.status(200).json({ success: true, data: items });
    } catch (error) {
      next(error);
    }
  }

  async addSkillToCourse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const item = await this.courseSkillService.addSkillToCourse(
        req.body as ICreateCourseSkill,
      );
      res.status(201).json({
        success: true,
        message: "Skill assigned to course successfully",
        data: item,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCourseSkillPosition(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { courseId, skillId } = req.params;
      if (
        !courseId ||
        typeof courseId !== "string" ||
        !skillId ||
        typeof skillId !== "string"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid or missing courseId or skillId",
        });
        return;
      }

      const item = await this.courseSkillService.updateCourseSkillPosition(
        courseId,
        skillId,
        req.body as IUpdateCourseSkill,
      );
      res.status(200).json({
        success: true,
        message: "Course skill position updated successfully",
        data: item,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeSkillFromCourse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { courseId, skillId } = req.params;
      if (
        !courseId ||
        typeof courseId !== "string" ||
        !skillId ||
        typeof skillId !== "string"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid or missing courseId or skillId",
        });
        return;
      }

      await this.courseSkillService.removeSkillFromCourse(courseId, skillId);
      res.status(200).json({
        success: true,
        message: "Skill removed from course successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default CourseSkillController;
