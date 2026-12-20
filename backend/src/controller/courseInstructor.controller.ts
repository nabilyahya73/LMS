import type { Request, Response, NextFunction } from "express";
import CourseInstructorService from "../service/courseInstructor.service.js";
import type { IAssignInstructorDto } from "../repository/interfaces/ICourseInstructor.js";

export class CourseInstructorController {
  constructor(
    private service: CourseInstructorService = new CourseInstructorService(),
  ) {}

  public getAllAssignments = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const assignments = await this.service.getAllAssignments();
      res
        .status(200)
        .json({ success: true, count: assignments.length, data: assignments });
    } catch (error) {
      next(error);
    }
  };

  public assignInstructor = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const assignment = await this.service.assignInstructor(
        req.body as IAssignInstructorDto,
      );
      res
        .status(201)
        .json({
          success: true,
          message: "Instructor assigned to course successfully",
          data: assignment,
        });
    } catch (error) {
      next(error);
    }
  };

  public removeAssignment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { course_id, instructor_id } = req.params;
      if (
        !course_id ||
        !instructor_id ||
        typeof course_id !== "string" ||
        typeof instructor_id !== "string"
      ) {
        res
          .status(400)
          .json({
            success: false,
            message: "Invalid or missing course_id or instructor_id parameters",
          });
        return;
      }
      await this.service.removeAssignment(course_id, instructor_id);
      res
        .status(200)
        .json({
          success: true,
          message: "Instructor unassigned from course successfully",
        });
    } catch (error) {
      next(error);
    }
  };
}

export default CourseInstructorController;
