export interface ICourseSkill {
    id?: string;
    course_id: string;
    skill_id: string;
    position?: number;
    created_at?: Date | string;
    skill_name?: string;
    course_title?: string;
}
export interface ICreateCourseSkill {
    course_id: string;
    skill_id: string;
    position?: number;
}
export interface IUpdateCourseSkill {
    position?: number;
}
//# sourceMappingURL=ICourseSkill.d.ts.map