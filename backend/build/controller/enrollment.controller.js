function getStatusCode(error) {
    if (typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        typeof error.statusCode === "number") {
        return error.statusCode;
    }
    return 500;
}
function getErrorMessage(error) {
    if (error instanceof Error)
        return error.message;
    if (typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string") {
        return error.message;
    }
    return "Internal server error";
}
export class EnrollmentController {
    enrollmentService;
    constructor(enrollmentService) {
        this.enrollmentService = enrollmentService;
    }
    getAllEnrollments = async (_req, res) => {
        try {
            const enrollments = await this.enrollmentService.getAllEnrollments();
            res.status(200).json({ success: true, enrollments });
        }
        catch (error) {
            res
                .status(getStatusCode(error))
                .json({ success: false, message: getErrorMessage(error) });
        }
    };
    getMyEnrollments = async (req, res) => {
        try {
            const studentId = req.user?.id;
            if (!studentId) {
                res.status(401).json({ success: false, message: "Unauthorized user." });
                return;
            }
            const enrollments = await this.enrollmentService.getEnrollmentsByStudentId(studentId);
            res.status(200).json({ success: true, enrollments });
        }
        catch (error) {
            res
                .status(getStatusCode(error))
                .json({ success: false, message: getErrorMessage(error) });
        }
    };
    getEnrollmentById = async (req, res) => {
        try {
            const id = String(req.params.id ?? "").trim();
            if (!id) {
                res
                    .status(400)
                    .json({ success: false, message: "Enrollment ID is required." });
                return;
            }
            const enrollment = await this.enrollmentService.getEnrollmentById(id);
            res.status(200).json({ success: true, enrollment });
        }
        catch (error) {
            res
                .status(getStatusCode(error))
                .json({ success: false, message: getErrorMessage(error) });
        }
    };
    createEnrollment = async (req, res) => {
        try {
            const newEnrollment = await this.enrollmentService.createEnrollment(req.body ?? {});
            res.status(201).json({ success: true, enrollment: newEnrollment });
        }
        catch (error) {
            res
                .status(getStatusCode(error))
                .json({ success: false, message: getErrorMessage(error) });
        }
    };
    deleteEnrollment = async (req, res) => {
        try {
            const id = String(req.params.id ?? "").trim();
            if (!id) {
                res
                    .status(400)
                    .json({ success: false, message: "Enrollment ID is required." });
                return;
            }
            const deleted = await this.enrollmentService.deleteEnrollment(id);
            if (!deleted) {
                res
                    .status(404)
                    .json({ success: false, message: "Enrollment not found." });
                return;
            }
            res
                .status(200)
                .json({ success: true, message: "Enrollment deleted successfully." });
        }
        catch (error) {
            res
                .status(getStatusCode(error))
                .json({ success: false, message: getErrorMessage(error) });
        }
    };
}
export default EnrollmentController;
//# sourceMappingURL=enrollment.controller.js.map