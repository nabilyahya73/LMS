import type { Request, Response, NextFunction } from "express";
import type EnrollmentRequestService from "../service/enrollmentRequest.service.js";
import type { IReviewEnrollmentRequestDto } from "../repository/interfaces/IEnrollmentRequest.js";

function parseRequestId(rawId: unknown): string | null {
  if (typeof rawId !== "string") return null;
  const trimmed = rawId.trim();
  return trimmed.length > 0 ? trimmed : null;
}

class EnrollmentRequestController {
  constructor(
    private readonly enrollmentRequestService: EnrollmentRequestService,
  ) {}

  public create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const request = await this.enrollmentRequestService.createRequest(
        req.body ?? {},
      );
      res.status(201).json({
        success: true,
        message:
          "Enrollment request submitted. An administrator will review your request shortly.",
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  };

  public getAll = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const status =
        typeof req.query.status === "string" && req.query.status.trim() !== ""
          ? req.query.status.trim()
          : undefined;

      const requests =
        await this.enrollmentRequestService.getAllRequests(status);

      res.status(200).json({
        success: true,
        count: requests.length,
        data: { requests },
      });
    } catch (error) {
      next(error);
    }
  };

  public approve = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestId = parseRequestId(req.params.id);
      const adminId = (req as Request & { user?: { id?: string } }).user?.id;

      if (!requestId) {
        res.status(400).json({ success: false, message: "Invalid request ID" });
        return;
      }
      if (!adminId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const result = await this.enrollmentRequestService.approveRequest(
        requestId,
        adminId,
      );

      res.status(200).json({
        success: true,
        message:
          "Enrollment request approved and student enrollment activated.",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  public reject = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestId = parseRequestId(req.params.id);
      const adminId = (req as Request & { user?: { id?: string } }).user?.id;

      if (!requestId) {
        res.status(400).json({ success: false, message: "Invalid request ID" });
        return;
      }
      if (!adminId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const payload: IReviewEnrollmentRequestDto =
        req.body && typeof req.body === "object" ? req.body : {};

      const request = await this.enrollmentRequestService.rejectRequest(
        requestId,
        adminId,
        payload,
      );

      res.status(200).json({
        success: true,
        message: "Enrollment request rejected.",
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default EnrollmentRequestController;
