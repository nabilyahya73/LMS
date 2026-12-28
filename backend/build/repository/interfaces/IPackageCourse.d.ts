export default interface IPackageCourse {
    id: string;
    package_id: string;
    course_id: string;
    position: number;
    added_at: Date;
}
export interface IAssignPackageCourseDto {
    package_id: string;
    course_id: string;
    position?: number;
}
//# sourceMappingURL=IPackageCourse.d.ts.map