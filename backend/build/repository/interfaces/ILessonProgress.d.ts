export interface ILessonProgress {
    id: string;
    enrollment_id: string;
    lesson_id: string;
    is_completed: boolean | number;
    last_position_seconds: number;
    completed_at: Date | string | null;
    updated_at: Date | string;
}
export interface ILessonProgressDetails extends ILessonProgress {
    lesson_title: string;
    lesson_position: number;
    duration_seconds: number | null;
    course_id: string;
    student_id: string;
}
export interface IUpsertLessonProgressDto {
    enrollment_id: string;
    lesson_id: string;
    is_completed?: boolean;
    last_position_seconds?: number;
}
//# sourceMappingURL=ILessonProgress.d.ts.map