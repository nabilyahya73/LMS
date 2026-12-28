import type { Request, Response, NextFunction } from "express";
import LessonProgressService from "../service/lessonProgress.service.js";
export declare class LessonProgressController {
    private readonly lessonProgressService;
    constructor(lessonProgressService: LessonProgressService);
    getAllProgress: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
    getProgressById: (req: Request<{
        id: string;
    }>, res: Response, next: NextFunction) => Promise<void>;
    getProgressByEnrollment: (req: Request<{
        enrollmentId: string;
    }>, res: Response, next: NextFunction) => Promise<void>;
    getMyCourseProgress: (req: Request<{
        courseId: string;
    }>, res: Response, next: NextFunction) => Promise<void>;
    saveProgress: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateProgress: (req: Request<{
        id: string;
    }>, res: Response, next: NextFunction) => Promise<void>;
    deleteProgress: (req: Request<{
        id: string;
    }>, res: Response, next: NextFunction) => Promise<void>;
}
export default LessonProgressController;
//# sourceMappingURL=lessonProgress.controller.d.ts.map