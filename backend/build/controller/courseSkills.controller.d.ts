import type { Request, Response, NextFunction } from "express";
import CourseSkillService from "../service/courseSkill.service.js";
export declare class CourseSkillController {
    private courseSkillService;
    constructor(courseSkillService?: CourseSkillService);
    getAllCourseSkills(req: Request, res: Response, next: NextFunction): Promise<void>;
    getSkillsByCourseId(req: Request, res: Response, next: NextFunction): Promise<void>;
    addSkillToCourse(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateCourseSkillPosition(req: Request, res: Response, next: NextFunction): Promise<void>;
    removeSkillFromCourse(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export default CourseSkillController;
//# sourceMappingURL=courseSkills.controller.d.ts.map