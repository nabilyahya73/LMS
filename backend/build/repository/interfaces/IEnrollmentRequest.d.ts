export type EnrollmentRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export interface IEnrollmentRequest {
    id: string;
    full_name: string;
    email: string;
    password_hash: string;
    course_id: string | null;
    package_id?: string | null;
    status: EnrollmentRequestStatus;
    rejection_reason?: string | null;
    reviewed_by?: string | null;
    created_at?: Date | string;
    reviewed_at?: Date | string | null;
}
export interface IEnrollmentRequestWithDetails extends IEnrollmentRequest {
    course_title?: string | null;
    package_title?: string | null;
    reviewer_name?: string | null;
}
export interface ICreateEnrollmentRequestDto {
    full_name: string;
    email: string;
    password: string;
    course_id?: string | null;
    package_id?: string | null;
}
export interface IReviewEnrollmentRequestDto {
    rejection_reason?: string | null;
}
//# sourceMappingURL=IEnrollmentRequest.d.ts.map