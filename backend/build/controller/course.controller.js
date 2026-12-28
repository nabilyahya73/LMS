import "multer";
import CourseService from "../service/course.service.js";
export class CourseController {
    courseService;
    constructor(courseService = new CourseService()) {
        this.courseService = courseService;
    }
    async getAllCourses(req, res, next) {
        try {
            const courses = await this.courseService.getAllCourses();
            res.status(200).json({ success: true, data: courses });
        }
        catch (error) {
            next(error);
        }
    }
    async getCourseById(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing course ID" });
                return;
            }
            const course = await this.courseService.getCourseById(id);
            res.status(200).json({ success: true, data: course });
        }
        catch (error) {
            next(error);
        }
    }
    async getCourseBySlug(req, res, next) {
        try {
            const { slug } = req.params;
            if (!slug || typeof slug !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing course slug" });
                return;
            }
            const course = await this.courseService.getCourseBySlug(slug);
            res.status(200).json({ success: true, data: course });
        }
        catch (error) {
            next(error);
        }
    }
    async createCourse(req, res, next) {
        try {
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const course = await this.courseService.createCourse(req.body, file);
            res.status(201).json({
                success: true,
                message: "Course created successfully",
                data: course,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async updateCourse(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing course ID" });
                return;
            }
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const course = await this.courseService.updateCourse(id, req.body, file);
            res.status(200).json({
                success: true,
                message: "Course updated successfully",
                data: course,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async deleteCourse(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing course ID" });
                return;
            }
            await this.courseService.deleteCourse(id);
            res.status(200).json({
                success: true,
                message: "Course deleted successfully",
            });
        }
        catch (error) {
            next(error);
        }
    }
}
export default CourseController;
//# sourceMappingURL=course.controller.js.map