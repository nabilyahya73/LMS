import type { ILessonProgress, ILessonProgressDetails, IUpsertLessonProgressDto } from "./interfaces/ILessonProgress.js";
import IRepository from "./interfaces/IRepository.js";
export declare class LessonProgressRepository implements IRepository<ILessonProgress> {
    findAll(): Promise<ILessonProgressDetails[]>;
    findById(id: string): Promise<ILessonProgressDetails | null>;
    findByEnrollmentAndLesson(enrollmentId: string, lessonId: string): Promise<ILessonProgress | null>;
    findByEnrollmentId(enrollmentId: string): Promise<ILessonProgressDetails[]>;
    findByStudentAndCourse(studentId: string, courseId: string): Promise<ILessonProgressDetails[]>;
    create(item: ILessonProgress): Promise<ILessonProgress>;
    upsert(item: IUpsertLessonProgressDto): Promise<ILessonProgress>;
    update(id: string, item: Partial<ILessonProgress>): Promise<ILessonProgress | null>;
    delete(id: string): Promise<boolean>;
}
export default LessonProgressRepository;
//# sourceMappingURL=LessonProgressRepository.d.ts.map