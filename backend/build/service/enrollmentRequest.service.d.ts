import type { ICreateEnrollmentRequestDto, IReviewEnrollmentRequestDto } from "../repository/interfaces/IEnrollmentRequest.js";
declare class EnrollmentRequestService {
    private getRepo;
    createRequest(input: ICreateEnrollmentRequestDto): Promise<{
        id: string;
        full_name: string;
        email: string;
        course_id: string | null;
        package_id?: string | null;
        status: import("../repository/interfaces/IEnrollmentRequest.js").EnrollmentRequestStatus;
        rejection_reason?: string | null;
        reviewed_by?: string | null;
        created_at?: Date | string;
        reviewed_at?: Date | string | null;
        course_title?: string | null;
        package_title?: string | null;
        reviewer_name?: string | null;
    }>;
    getAllRequests(statusFilter?: string): Promise<{
        id: string;
        full_name: string;
        email: string;
        course_id: string | null;
        package_id?: string | null;
        status: import("../repository/interfaces/IEnrollmentRequest.js").EnrollmentRequestStatus;
        rejection_reason?: string | null;
        reviewed_by?: string | null;
        created_at?: Date | string;
        reviewed_at?: Date | string | null;
        course_title?: string | null;
        package_title?: string | null;
        reviewer_name?: string | null;
    }[]>;
    approveRequest(requestId: string, adminId: string): Promise<{
        request: {
            id: string;
            full_name: string;
            email: string;
            course_id: string | null;
            package_id?: string | null;
            status: import("../repository/interfaces/IEnrollmentRequest.js").EnrollmentRequestStatus;
            rejection_reason?: string | null;
            reviewed_by?: string | null;
            created_at?: Date | string;
            reviewed_at?: Date | string | null;
            course_title?: string | null;
            package_title?: string | null;
            reviewer_name?: string | null;
        };
        userId: string;
        enrollmentId: string;
        enrollmentIds: string[];
    }>;
    rejectRequest(requestId: string, adminId: string, input?: IReviewEnrollmentRequestDto): Promise<{
        id: string;
        full_name: string;
        email: string;
        course_id: string | null;
        package_id?: string | null;
        status: import("../repository/interfaces/IEnrollmentRequest.js").EnrollmentRequestStatus;
        rejection_reason?: string | null;
        reviewed_by?: string | null;
        created_at?: Date | string;
        reviewed_at?: Date | string | null;
        course_title?: string | null;
        package_title?: string | null;
        reviewer_name?: string | null;
    }>;
}
export default EnrollmentRequestService;
//# sourceMappingURL=enrollmentRequest.service.d.ts.map