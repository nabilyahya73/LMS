import type { Request, Response, NextFunction } from "express";
import InstructorService from "../service/instructor.service.js";
import type {
  ICreateInstructorDto,
  IUpdateInstructorDto,
} from "../repository/interfaces/IInstructor.js";

export class InstructorController {
  constructor(
    private instructorService: InstructorService = new InstructorService(),
  ) {}

  public getAllInstructors = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const instructors = await this.instructorService.getAllInstructors();
      res
        .status(200)
        .json({ success: true, count: instructors.length, data: instructors });
    } catch (error) {
      next(error);
    }
  };

  public getInstructorById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }

      const instructor = await this.instructorService.getInstructorById(id);
      res.status(200).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };

  public createInstructor = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;
      const instructor = await this.instructorService.createInstructor(
        req.body as ICreateInstructorDto,
        file,
      );
      res
        .status(201)
        .json({
          success: true,
          message: "Instructor created successfully",
          data: instructor,
        });
    } catch (error) {
      next(error);
    }
  };

  public updateInstructor = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }

      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;
      const instructor = await this.instructorService.updateInstructor(
        id,
        req.body as IUpdateInstructorDto,
        file,
      );
      res
        .status(200)
        .json({
          success: true,
          message: "Instructor updated successfully",
          data: instructor,
        });
    } catch (error) {
      next(error);
    }
  };

  public deleteInstructor = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }

      await this.instructorService.deleteInstructor(id);
      res
        .status(200)
        .json({ success: true, message: "Instructor deleted successfully" });
    } catch (error) {
      next(error);
    }
  };
}

export default InstructorController;
