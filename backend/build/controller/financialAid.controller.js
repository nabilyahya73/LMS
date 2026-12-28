class FinancialAidController {
    financialAidService;
    constructor(financialAidService) {
        this.financialAidService = financialAidService;
    }
    getAllRequests = async (req, res, next) => {
        try {
            const requests = await this.financialAidService.getAllRequests();
            res
                .status(200)
                .json({
                success: true,
                count: requests.length,
                data: { financial_aid: requests },
            });
        }
        catch (error) {
            next(error);
        }
    };
    getRequestById = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            const request = await this.financialAidService.getRequestById(id);
            res.status(200).json({ success: true, data: { financial_aid: request } });
        }
        catch (error) {
            next(error);
        }
    };
    createRequest = async (req, res, next) => {
        try {
            const studentId = req.user?.id;
            if (!studentId) {
                res
                    .status(401)
                    .json({ success: false, message: "Unauthorized. Please log in." });
                return;
            }
            const request = await this.financialAidService.createRequest(studentId, req.body);
            res.status(201).json({
                success: true,
                message: "Financial aid request submitted successfully",
                data: { financial_aid: request },
            });
        }
        catch (error) {
            next(error);
        }
    };
    reviewRequest = async (req, res, next) => {
        try {
            const { id } = req.params;
            const adminId = req.user?.id;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            if (!adminId) {
                res
                    .status(401)
                    .json({ success: false, message: "Unauthorized. Please log in." });
                return;
            }
            const { status } = req.body;
            const updated = await this.financialAidService.reviewRequest(id, adminId, status);
            res.status(200).json({
                success: true,
                message: `Financial aid request ${status.toLowerCase()} successfully`,
                data: { financial_aid: updated },
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteRequest = async (req, res, next) => {
        try {
            const { id } = req.params;
            const userId = req.user?.id;
            const userRole = req.user?.role;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            if (!userId || !userRole) {
                res
                    .status(401)
                    .json({ success: false, message: "Unauthorized. Please log in." });
                return;
            }
            await this.financialAidService.deleteRequest(id, userId, userRole);
            res
                .status(200)
                .json({
                success: true,
                message: "Financial aid request deleted successfully",
            });
        }
        catch (error) {
            next(error);
        }
    };
}
export default FinancialAidController;
//# sourceMappingURL=financialAid.controller.js.map