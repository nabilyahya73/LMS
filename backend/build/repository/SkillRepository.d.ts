import type { ISkill } from "./interfaces/ISkill.js";
import type IRepository from "./interfaces/IRepository.js";
declare class SkillRepository implements IRepository<ISkill> {
    constructor();
    findAll(): Promise<ISkill[]>;
    findById(id: string): Promise<ISkill | null>;
    findByName(name: string): Promise<ISkill | null>;
    create(item: ISkill): Promise<ISkill>;
    update(id: string, item: Partial<ISkill>): Promise<ISkill | null>;
    delete(id: string): Promise<boolean>;
}
export default SkillRepository;
//# sourceMappingURL=SkillRepository.d.ts.map