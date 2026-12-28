import LessonService from "../service/lesson.service.js";
export class LessonController {
    lessonService;
    constructor(lessonService = new LessonService()) {
        this.lessonService = lessonService;
    }
    async getAllLessons(req, res, next) {
        try {
            const lessons = await this.lessonService.getAllLessons();
            res.status(200).json({ success: true, data: lessons });
        }
        catch (error) {
            next(error);
        }
    }
    async getLessonsByCourseId(req, res, next) {
        try {
            const { courseId } = req.params;
            if (!courseId || typeof courseId !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing course ID" });
                return;
            }
            const lessons = await this.lessonService.getLessonsByCourseId(courseId);
            res.status(200).json({ success: true, data: lessons });
        }
        catch (error) {
            next(error);
        }
    }
    async getLessonById(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing lesson ID" });
                return;
            }
            const lesson = await this.lessonService.getLessonById(id);
            res.status(200).json({ success: true, data: lesson });
        }
        catch (error) {
            next(error);
        }
    }
    async createLesson(req, res, next) {
        try {
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const lesson = await this.lessonService.createLesson(req.body, file);
            res.status(201).json({
                success: true,
                message: "Lesson created successfully",
                data: lesson,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async updateLesson(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing lesson ID" });
                return;
            }
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const lesson = await this.lessonService.updateLesson(id, req.body, file);
            res.status(200).json({
                success: true,
                message: "Lesson updated successfully",
                data: lesson,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async deleteLesson(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing lesson ID" });
                return;
            }
            await this.lessonService.deleteLesson(id);
            res.status(200).json({
                success: true,
                message: "Lesson deleted successfully",
            });
        }
        catch (error) {
            next(error);
        }
    }
}
export default LessonController;
//# sourceMappingURL=lesson.controller.js.map