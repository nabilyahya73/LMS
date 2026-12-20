import type { Request, Response, NextFunction } from "express";
import FeedbackService from "../service/feedback.service.js";

class FeedbackController {
  constructor(private feedbackService: FeedbackService) {}

  public getAllFeedback = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const feedbackList = await this.feedbackService.getAllFeedback();
      res.status(200).json({
        success: true,
        count: feedbackList.length,
        data: { feedback: feedbackList },
      });
    } catch (error) {
      next(error);
    }
  };

  public getFeedbackById = async (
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
      const feedback = await this.feedbackService.getFeedbackById(id);
      res.status(200).json({ success: true, data: { feedback } });
    } catch (error) {
      next(error);
    }
  };

  public createFeedback = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const studentId = req.user?.id;
      if (!studentId) {
        res
          .status(401)
          .json({ success: false, message: "Unauthorized. Please log in." });
        return;
      }
      const feedback = await this.feedbackService.createFeedback(
        studentId,
        req.body,
      );
      res.status(201).json({
        success: true,
        message: "Feedback submitted successfully",
        data: { feedback },
      });
    } catch (error) {
      next(error);
    }
  };

  public updateFeedback = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      const studentId = req.user?.id;
      const userRole = req.user?.role;

      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }
      if (!studentId || !userRole) {
        res
          .status(401)
          .json({ success: false, message: "Unauthorized. Please log in." });
        return;
      }

      const feedback = await this.feedbackService.updateFeedback(
        id,
        studentId,
        userRole,
        req.body,
      );
      res.status(200).json({
        success: true,
        message: "Feedback updated successfully",
        data: { feedback },
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteFeedback = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      const studentId = req.user?.id;
      const userRole = req.user?.role;

      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }
      if (!studentId || !userRole) {
        res
          .status(401)
          .json({ success: false, message: "Unauthorized. Please log in." });
        return;
      }

      await this.feedbackService.deleteFeedback(id, studentId, userRole);
      res
        .status(200)
        .json({ success: true, message: "Feedback deleted successfully" });
    } catch (error) {
      next(error);
    }
  };
}

export default FeedbackController;
