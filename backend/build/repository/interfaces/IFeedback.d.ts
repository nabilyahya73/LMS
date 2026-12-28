export default interface IFeedback {
    id: string;
    student_id: string;
    course_id: string;
    rating: number;
    comment?: string | null;
    created_at: Date;
    updated_at: Date;
}
export interface ICreateFeedbackDto {
    course_id: string;
    rating: number;
    comment?: string;
}
export interface IUpdateFeedbackDto {
    rating?: number;
    comment?: string;
}
//# sourceMappingURL=IFeedback.d.ts.map