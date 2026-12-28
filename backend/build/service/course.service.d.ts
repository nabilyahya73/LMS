import type { ICourse, ICreateCourse, IUpdateCourse } from "../repository/interfaces/ICourse.js";
export declare class CourseService {
    private uploadImageToR2;
    private deleteImageFromR2;
    getAllCourses(): Promise<ICourse[]>;
    getCourseById(id: string): Promise<ICourse>;
    getCourseBySlug(slug: string): Promise<ICourse>;
    createCourse(data: ICreateCourse, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ICourse>;
    updateCourse(id: string, data: IUpdateCourse, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ICourse>;
    deleteCourse(id: string): Promise<boolean>;
}
export default CourseService;
//# sourceMappingURL=course.service.d.ts.map