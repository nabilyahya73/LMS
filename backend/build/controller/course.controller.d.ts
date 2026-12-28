import type { Request, Response, NextFunction } from "express";
import "multer";
import CourseService from "../service/course.service.js";
export declare class CourseController {
    private courseService;
    constructor(courseService?: CourseService);
    getAllCourses(req: Request, res: Response, next: NextFunction): Promise<void>;
    getCourseById(req: Request, res: Response, next: NextFunction): Promise<void>;
    getCourseBySlug(req: Request, res: Response, next: NextFunction): Promise<void>;
    createCourse(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateCourse(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteCourse(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export default CourseController;
//# sourceMappingURL=course.controller.d.ts.map