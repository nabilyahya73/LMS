import type { Request, Response } from "express";
export declare class InterviewController {
    getCompanies(req: Request, res: Response): Promise<void>;
    getCompanyBySlug(req: Request, res: Response): Promise<void>;
    getQuestions(req: Request, res: Response): Promise<void>;
    /**
     * Primary workflow endpoint:
     * Frontend sends { jobTitle (or jobPosition), jobDescription, company?, companySlug?, experienceLevel?, difficulty? }
     * Loads all companies & questions from MySQL -> DeepSeek analyzes & returns
     * job analysis + all questions grouped across Phase 1, Phase 2, and Phase 3.
     */
    prepareInterview(req: Request, res: Response): Promise<void>;
    submitTurn(req: Request, res: Response): Promise<void>;
    completeSession(req: Request, res: Response): Promise<void>;
}
export declare const interviewController: InterviewController;
export default InterviewController;
//# sourceMappingURL=interview.controller.d.ts.map