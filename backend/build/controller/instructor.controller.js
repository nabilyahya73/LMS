import InstructorService from "../service/instructor.service.js";
export class InstructorController {
    instructorService;
    constructor(instructorService = new InstructorService()) {
        this.instructorService = instructorService;
    }
    getAllInstructors = async (req, res, next) => {
        try {
            const instructors = await this.instructorService.getAllInstructors();
            res
                .status(200)
                .json({ success: true, count: instructors.length, data: instructors });
        }
        catch (error) {
            next(error);
        }
    };
    getInstructorById = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            const instructor = await this.instructorService.getInstructorById(id);
            res.status(200).json({ success: true, data: instructor });
        }
        catch (error) {
            next(error);
        }
    };
    createInstructor = async (req, res, next) => {
        try {
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const instructor = await this.instructorService.createInstructor(req.body, file);
            res
                .status(201)
                .json({
                success: true,
                message: "Instructor created successfully",
                data: instructor,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateInstructor = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            const file = req.file
                ? {
                    buffer: req.file.buffer,
                    originalname: req.file.originalname,
                    mimetype: req.file.mimetype,
                }
                : undefined;
            const instructor = await this.instructorService.updateInstructor(id, req.body, file);
            res
                .status(200)
                .json({
                success: true,
                message: "Instructor updated successfully",
                data: instructor,
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteInstructor = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            await this.instructorService.deleteInstructor(id);
            res
                .status(200)
                .json({ success: true, message: "Instructor deleted successfully" });
        }
        catch (error) {
            next(error);
        }
    };
}
export default InstructorController;
//# sourceMappingURL=instructor.controller.js.map