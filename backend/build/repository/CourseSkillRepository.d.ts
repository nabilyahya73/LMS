import type { ICourseSkill } from "./interfaces/ICourseSkill.js";
import type IRepository from "./interfaces/IRepository.js";
declare class CourseSkillRepository implements IRepository<ICourseSkill> {
    constructor();
    findAll(): Promise<ICourseSkill[]>;
    findById(id: string): Promise<ICourseSkill | null>;
    findByCourseAndSkill(courseId: string, skillId: string): Promise<ICourseSkill | null>;
    findByCourseId(courseId: string): Promise<ICourseSkill[]>;
    getNextPosition(courseId: string): Promise<number>;
    create(item: ICourseSkill): Promise<ICourseSkill>;
    update(id: string, item: Partial<ICourseSkill>): Promise<ICourseSkill | null>;
    delete(id: string): Promise<boolean>;
    deleteByCourseAndSkill(courseId: string, skillId: string): Promise<boolean>;
}
export default CourseSkillRepository;
//# sourceMappingURL=CourseSkillRepository.d.ts.map