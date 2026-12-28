export type FinancialAidStatus = "PENDING" | "APPROVED" | "REJECTED";
export default interface IFinancialAid {
    id: string;
    student_id: string;
    course_id: string;
    reason: string;
    status: FinancialAidStatus;
    reviewed_by?: string | null;
    created_at: Date;
    updated_at: Date;
}
export interface ICreateFinancialAidDto {
    course_id: string;
    reason: string;
}
export interface IReviewFinancialAidDto {
    status: FinancialAidStatus;
}
//# sourceMappingURL=IFinancialAid.d.ts.map