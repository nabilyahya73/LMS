import type ICourseInstructor from "./interfaces/ICourseInstructor.js";
declare class CourseInstructorRepository {
    findAll(): Promise<ICourseInstructor[]>;
    findByCourseAndInstructor(course_id: string, instructor_id: string): Promise<ICourseInstructor | null>;
    create(item: ICourseInstructor): Promise<ICourseInstructor>;
    delete(course_id: string, instructor_id: string): Promise<boolean>;
}
export default CourseInstructorRepository;
//# sourceMappingURL=CourseInstructorRepository.d.ts.map