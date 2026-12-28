import type ICourseInstructor from "../repository/interfaces/ICourseInstructor.js";
import type { IAssignInstructorDto } from "../repository/interfaces/ICourseInstructor.js";
export declare class CourseInstructorService {
    private repository;
    getAllAssignments(): Promise<ICourseInstructor[]>;
    assignInstructor(data: IAssignInstructorDto): Promise<ICourseInstructor>;
    removeAssignment(course_id: string, instructor_id: string): Promise<boolean>;
}
export default CourseInstructorService;
//# sourceMappingURL=courseInstructor.service.d.ts.map