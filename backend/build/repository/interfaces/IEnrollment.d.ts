export type EnrollmentStatus = "ACTIVE" | "COMPLETED" | "CANCELLED" | "SUSPENDED";
export interface IEnrollment {
    id: string;
    student_id: string;
    course_id: string;
    package_id?: string | null;
    status: EnrollmentStatus;
    enrolled_at: Date | string;
    completed_at?: Date | string | null;
}
export interface IEnrollDetails extends IEnrollment {
    student_name?: string;
    student_email?: string;
    course_title?: string;
    package_title?: string | null;
}
export interface ICreateEnrollmentDto {
    full_name: string;
    email: string;
    course_id?: string | null;
    package_id?: string | null;
}
//# sourceMappingURL=IEnrollment.d.ts.map