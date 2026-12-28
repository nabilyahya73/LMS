import type { Request, Response, NextFunction } from "express";
import InstructorService from "../service/instructor.service.js";
export declare class InstructorController {
    private instructorService;
    constructor(instructorService?: InstructorService);
    getAllInstructors: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getInstructorById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createInstructor: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateInstructor: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteInstructor: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default InstructorController;
//# sourceMappingURL=instructor.controller.d.ts.map