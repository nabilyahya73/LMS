import type { Request, Response, NextFunction } from "express";
import CourseInstructorService from "../service/courseInstructor.service.js";
export declare class CourseInstructorController {
    private service;
    constructor(service?: CourseInstructorService);
    getAllAssignments: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    assignInstructor: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    removeAssignment: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default CourseInstructorController;
//# sourceMappingURL=courseInstructor.controller.d.ts.map