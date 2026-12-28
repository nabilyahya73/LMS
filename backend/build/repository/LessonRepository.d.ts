import type { ILesson, IUpdateLesson } from "./interfaces/ILesson.js";
export declare class LessonRepository {
    findAll(): Promise<ILesson[]>;
    findByCourseId(courseId: string): Promise<ILesson[]>;
    findById(id: string): Promise<ILesson | null>;
    create(lessonData: ILesson): Promise<ILesson>;
    update(id: string, updateData: IUpdateLesson): Promise<ILesson | null>;
    delete(id: string): Promise<boolean>;
}
export default LessonRepository;
//# sourceMappingURL=LessonRepository.d.ts.map