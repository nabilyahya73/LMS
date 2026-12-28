import type { ILessonProgress, IUpsertLessonProgressDto } from "../repository/interfaces/ILessonProgress.js";
export declare class LessonProgressService {
    getAllProgress(): Promise<ILessonProgress[]>;
    getProgressById(id: string): Promise<ILessonProgress>;
    getProgressByEnrollment(enrollmentId: string): Promise<ILessonProgress[]>;
    getStudentCourseProgress(studentId: string, courseId: string): Promise<ILessonProgress[]>;
    saveProgress(studentId: string, data: IUpsertLessonProgressDto): Promise<ILessonProgress>;
    updateProgress(id: string, data: Partial<ILessonProgress>): Promise<ILessonProgress>;
    deleteProgress(id: string): Promise<boolean>;
}
export default LessonProgressService;
//# sourceMappingURL=lessonProgress.service.d.ts.map