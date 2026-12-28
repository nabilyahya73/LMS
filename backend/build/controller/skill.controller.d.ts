import type { Request, Response, NextFunction } from "express";
import SkillService from "../service/skill.service.js";
export declare class SkillController {
    private skillService;
    constructor(skillService?: SkillService);
    getAllSkills(req: Request, res: Response, next: NextFunction): Promise<void>;
    getSkillById(req: Request, res: Response, next: NextFunction): Promise<void>;
    createSkill(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateSkill(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteSkill(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export default SkillController;
//# sourceMappingURL=skill.controller.d.ts.map