function parseRequestId(rawId) {
    if (typeof rawId !== "string")
        return null;
    const trimmed = rawId.trim();
    return trimmed.length > 0 ? trimmed : null;
}
class EnrollmentRequestController {
    enrollmentRequestService;
    constructor(enrollmentRequestService) {
        this.enrollmentRequestService = enrollmentRequestService;
    }
    create = async (req, res, next) => {
        try {
            const request = await this.enrollmentRequestService.createRequest(req.body ?? {});
            res.status(201).json({
                success: true,
                message: "Enrollment request submitted. An administrator will review your request shortly.",
                data: { request },
            });
        }
        catch (error) {
            next(error);
        }
    };
    getAll = async (req, res, next) => {
        try {
            const status = typeof req.query.status === "string" && req.query.status.trim() !== ""
                ? req.query.status.trim()
                : undefined;
            const requests = await this.enrollmentRequestService.getAllRequests(status);
            res.status(200).json({
                success: true,
                count: requests.length,
                data: { requests },
            });
        }
        catch (error) {
            next(error);
        }
    };
    approve = async (req, res, next) => {
        try {
            const requestId = parseRequestId(req.params.id);
            const adminId = req.user?.id;
            if (!requestId) {
                res.status(400).json({ success: false, message: "Invalid request ID" });
                return;
            }
            if (!adminId) {
                res.status(401).json({ success: false, message: "Unauthorized" });
                return;
            }
            const result = await this.enrollmentRequestService.approveRequest(requestId, adminId);
            res.status(200).json({
                success: true,
                message: "Enrollment request approved and student enrollment activated.",
                data: result,
            });
        }
        catch (error) {
            next(error);
        }
    };
    reject = async (req, res, next) => {
        try {
            const requestId = parseRequestId(req.params.id);
            const adminId = req.user?.id;
            if (!requestId) {
                res.status(400).json({ success: false, message: "Invalid request ID" });
                return;
            }
            if (!adminId) {
                res.status(401).json({ success: false, message: "Unauthorized" });
                return;
            }
            const payload = req.body && typeof req.body === "object" ? req.body : {};
            const request = await this.enrollmentRequestService.rejectRequest(requestId, adminId, payload);
            res.status(200).json({
                success: true,
                message: "Enrollment request rejected.",
                data: { request },
            });
        }
        catch (error) {
            next(error);
        }
    };
}
export default EnrollmentRequestController;
//# sourceMappingURL=enrollmentRequest.controller.js.map