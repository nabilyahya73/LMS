import type { Request, Response, NextFunction } from "express";
import FeedbackService from "../service/feedback.service.js";
declare class FeedbackController {
    private feedbackService;
    constructor(feedbackService: FeedbackService);
    getAllFeedback: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getFeedbackById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createFeedback: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateFeedback: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteFeedback: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default FeedbackController;
//# sourceMappingURL=feedback.controller.d.ts.map