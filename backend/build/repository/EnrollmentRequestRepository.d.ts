import type IRepository from "./interfaces/IRepository.js";
import type { IEnrollmentRequest, IEnrollmentRequestWithDetails } from "./interfaces/IEnrollmentRequest.js";
declare class EnrollmentRequestRepository implements IRepository<IEnrollmentRequest> {
    private readonly selectWithDetails;
    findAll(): Promise<IEnrollmentRequestWithDetails[]>;
    findById(id: string): Promise<IEnrollmentRequestWithDetails | null>;
    findByEmailAndCourse(email: string, courseId: string): Promise<IEnrollmentRequest | null>;
    findByEmailAndPackage(email: string, packageId: string): Promise<IEnrollmentRequest | null>;
    create(item: IEnrollmentRequest): Promise<IEnrollmentRequest>;
    update(id: string, item: Partial<IEnrollmentRequest>): Promise<IEnrollmentRequest | null>;
    delete(id: string): Promise<boolean>;
    private upsertCourseEnrollment;
    approveRequest(requestId: string, adminId: string): Promise<{
        request: IEnrollmentRequestWithDetails;
        userId: string;
        enrollmentId: string;
        enrollmentIds: string[];
    }>;
}
export default EnrollmentRequestRepository;
//# sourceMappingURL=EnrollmentRequestRepository.d.ts.map