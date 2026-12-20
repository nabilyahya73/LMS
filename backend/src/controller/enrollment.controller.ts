import { Request, Response } from "express";
import EnrollmentService from "../service/enrollment.service.js";

function getStatusCode(error: unknown): number {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof (error as { statusCode?: unknown }).statusCode === "number"
  ) {
    return (error as { statusCode: number }).statusCode;
  }
  return 500;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "Internal server error";
}

export class EnrollmentController {
  private enrollmentService: EnrollmentService;

  constructor(enrollmentService: EnrollmentService) {
    this.enrollmentService = enrollmentService;
  }

  getAllEnrollments = async (_req: Request, res: Response): Promise<void> => {
    try {
      const enrollments = await this.enrollmentService.getAllEnrollments();
      res.status(200).json({ success: true, enrollments });
    } catch (error: unknown) {
      res
        .status(getStatusCode(error))
        .json({ success: false, message: getErrorMessage(error) });
    }
  };

  getMyEnrollments = async (
    req: Request & { user?: { id?: string } },
    res: Response,
  ): Promise<void> => {
    try {
      const studentId = req.user?.id;
      if (!studentId) {
        res.status(401).json({ success: false, message: "Unauthorized user." });
        return;
      }
      const enrollments =
        await this.enrollmentService.getEnrollmentsByStudentId(studentId);
      res.status(200).json({ success: true, enrollments });
    } catch (error: unknown) {
      res
        .status(getStatusCode(error))
        .json({ success: false, message: getErrorMessage(error) });
    }
  };

  getEnrollmentById = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id ?? "").trim();
      if (!id) {
        res
          .status(400)
          .json({ success: false, message: "Enrollment ID is required." });
        return;
      }
      const enrollment = await this.enrollmentService.getEnrollmentById(id);
      res.status(200).json({ success: true, enrollment });
    } catch (error: unknown) {
      res
        .status(getStatusCode(error))
        .json({ success: false, message: getErrorMessage(error) });
    }
  };

  createEnrollment = async (req: Request, res: Response): Promise<void> => {
    try {
      const newEnrollment = await this.enrollmentService.createEnrollment(
        req.body ?? {},
      );
      res.status(201).json({ success: true, enrollment: newEnrollment });
    } catch (error: unknown) {
      res
        .status(getStatusCode(error))
        .json({ success: false, message: getErrorMessage(error) });
    }
  };

  deleteEnrollment = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id ?? "").trim();
      if (!id) {
        res
          .status(400)
          .json({ success: false, message: "Enrollment ID is required." });
        return;
      }
      const deleted = await this.enrollmentService.deleteEnrollment(id);
      if (!deleted) {
        res
          .status(404)
          .json({ success: false, message: "Enrollment not found." });
        return;
      }
      res
        .status(200)
        .json({ success: true, message: "Enrollment deleted successfully." });
    } catch (error: unknown) {
      res
        .status(getStatusCode(error))
        .json({ success: false, message: getErrorMessage(error) });
    }
  };
}

export default EnrollmentController;
