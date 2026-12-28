import CourseSkillRepository from "../repository/CourseSkillRepository.js";
import type { ICourseSkill, ICreateCourseSkill, IUpdateCourseSkill } from "../repository/interfaces/ICourseSkill.js";
export declare class CourseSkillService {
    private courseSkillRepo;
    constructor(courseSkillRepo?: CourseSkillRepository);
    getAllCourseSkills(): Promise<ICourseSkill[]>;
    getSkillsByCourseId(courseId: string): Promise<ICourseSkill[]>;
    addSkillToCourse(data: ICreateCourseSkill): Promise<ICourseSkill>;
    updateCourseSkillPosition(courseId: string, skillId: string, data: IUpdateCourseSkill): Promise<ICourseSkill>;
    removeSkillFromCourse(courseId: string, skillId: string): Promise<boolean>;
}
export default CourseSkillService;
//# sourceMappingURL=courseSkill.service.d.ts.map