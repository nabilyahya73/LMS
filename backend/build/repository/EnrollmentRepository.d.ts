import type { IEnrollment, IEnrollDetails } from "./interfaces/IEnrollment.js";
import IRepository from "./interfaces/IRepository.js";
export declare class EnrollmentRepository implements IRepository<IEnrollment> {
    findAll(): Promise<IEnrollDetails[]>;
    findById(id: string): Promise<IEnrollDetails | null>;
    findByStudentId(studentId: string): Promise<any[]>;
    findByStudentAndCourse(studentId: string, courseId: string): Promise<IEnrollment | null>;
    create(item: any): Promise<IEnrollment>;
    update(id: string, item: any): Promise<IEnrollment | null>;
    delete(id: string): Promise<boolean>;
}
export default EnrollmentRepository;
//# sourceMappingURL=EnrollmentRepository.d.ts.map