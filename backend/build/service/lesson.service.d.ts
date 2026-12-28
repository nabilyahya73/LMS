import type { ILesson, ICreateLesson, IUpdateLesson } from "../repository/interfaces/ILesson.js";
export declare class LessonService {
    private uploadVideoToR2;
    private deleteVideoFromR2;
    getAllLessons(): Promise<ILesson[]>;
    getLessonsByCourseId(courseId: string): Promise<ILesson[]>;
    getLessonById(id: string): Promise<ILesson>;
    createLesson(data: ICreateLesson, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ILesson>;
    updateLesson(id: string, data: IUpdateLesson, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ILesson>;
    deleteLesson(id: string): Promise<boolean>;
}
export default LessonService;
//# sourceMappingURL=lesson.service.d.ts.map