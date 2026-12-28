import CourseInstructorService from "../service/courseInstructor.service.js";
export class CourseInstructorController {
    service;
    constructor(service = new CourseInstructorService()) {
        this.service = service;
    }
    getAllAssignments = async (req, res, next) => {
        try {
            const assignments = await this.service.getAllAssignments();
            res
                .status(200)
                .json({ success: true, count: assignments.length, data: assignments });
        }
        catch (error) {
            next(error);
        }
    };
    assignInstructor = async (req, res, next) => {
        try {
            const assignment = await this.service.assignInstructor(req.body);
            res
                .status(201)
                .json({
                success: true,
                message: "Instructor assigned to course successfully",
                data: assignment,
            });
        }
        catch (error) {
            next(error);
        }
    };
    removeAssignment = async (req, res, next) => {
        try {
            const { course_id, instructor_id } = req.params;
            if (!course_id ||
                !instructor_id ||
                typeof course_id !== "string" ||
                typeof instructor_id !== "string") {
                res
                    .status(400)
                    .json({
                    success: false,
                    message: "Invalid or missing course_id or instructor_id parameters",
                });
                return;
            }
            await this.service.removeAssignment(course_id, instructor_id);
            res
                .status(200)
                .json({
                success: true,
                message: "Instructor unassigned from course successfully",
            });
        }
        catch (error) {
            next(error);
        }
    };
}
export default CourseInstructorController;
//# sourceMappingURL=courseInstructor.controller.js.map