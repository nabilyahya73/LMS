import type { Request, Response, NextFunction } from "express";
import LessonService from "../service/lesson.service.js";
export declare class LessonController {
    private lessonService;
    constructor(lessonService?: LessonService);
    getAllLessons(req: Request, res: Response, next: NextFunction): Promise<void>;
    getLessonsByCourseId(req: Request, res: Response, next: NextFunction): Promise<void>;
    getLessonById(req: Request, res: Response, next: NextFunction): Promise<void>;
    createLesson(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateLesson(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteLesson(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export default LessonController;
//# sourceMappingURL=lesson.controller.d.ts.map