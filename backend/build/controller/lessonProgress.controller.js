export class LessonProgressController {
    lessonProgressService;
    constructor(lessonProgressService) {
        this.lessonProgressService = lessonProgressService;
    }
    getAllProgress = async (_req, res, next) => {
        try {
            const records = await this.lessonProgressService.getAllProgress();
            res.status(200).json({ success: true, data: records });
        }
        catch (error) {
            next(error);
        }
    };
    getProgressById = async (req, res, next) => {
        try {
            const record = await this.lessonProgressService.getProgressById(req.params.id);
            res.status(200).json({ success: true, data: record });
        }
        catch (error) {
            next(error);
        }
    };
    getProgressByEnrollment = async (req, res, next) => {
        try {
            const records = await this.lessonProgressService.getProgressByEnrollment(req.params.enrollmentId);
            res.status(200).json({ success: true, data: records });
        }
        catch (error) {
            next(error);
        }
    };
    getMyCourseProgress = async (req, res, next) => {
        try {
            const studentId = req.user?.id;
            const records = await this.lessonProgressService.getStudentCourseProgress(studentId, req.params.courseId);
            res.status(200).json({ success: true, data: records });
        }
        catch (error) {
            next(error);
        }
    };
    saveProgress = async (req, res, next) => {
        try {
            const studentId = req.user?.id;
            const progress = await this.lessonProgressService.saveProgress(studentId, req.body);
            res.status(200).json({ success: true, data: progress });
        }
        catch (error) {
            next(error);
        }
    };
    updateProgress = async (req, res, next) => {
        try {
            const progress = await this.lessonProgressService.updateProgress(req.params.id, req.body);
            res.status(200).json({ success: true, data: progress });
        }
        catch (error) {
            next(error);
        }
    };
    deleteProgress = async (req, res, next) => {
        try {
            await this.lessonProgressService.deleteProgress(req.params.id);
            res
                .status(200)
                .json({ success: true, message: "Lesson progress deleted." });
        }
        catch (error) {
            next(error);
        }
    };
}
export default LessonProgressController;
//# sourceMappingURL=lessonProgress.controller.js.map