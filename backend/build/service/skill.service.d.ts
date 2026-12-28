import type { ISkill, ICreateSkill, IUpdateSkill } from "../repository/interfaces/ISkill.js";
export declare class SkillService {
    getAllSkills(): Promise<ISkill[]>;
    getSkillById(id: string): Promise<ISkill>;
    createSkill(data: ICreateSkill): Promise<ISkill>;
    updateSkill(id: string, data: IUpdateSkill): Promise<ISkill>;
    deleteSkill(id: string): Promise<boolean>;
}
export default SkillService;
//# sourceMappingURL=skill.service.d.ts.map