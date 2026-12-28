class DiscountController {
    discountService;
    constructor(discountService) {
        this.discountService = discountService;
    }
    getAllDiscounts = async (req, res, next) => {
        try {
            const discounts = await this.discountService.getAllDiscounts();
            res
                .status(200)
                .json({ success: true, count: discounts.length, data: { discounts } });
        }
        catch (error) {
            next(error);
        }
    };
    getDiscountById = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            const discount = await this.discountService.getDiscountById(id);
            res.status(200).json({ success: true, data: { discount } });
        }
        catch (error) {
            next(error);
        }
    };
    createDiscount = async (req, res, next) => {
        try {
            const discount = await this.discountService.createDiscount(req.body);
            res.status(201).json({
                success: true,
                message: "Discount created successfully",
                data: { discount },
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateDiscount = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            const discount = await this.discountService.updateDiscount(id, req.body);
            res.status(200).json({
                success: true,
                message: "Discount updated successfully",
                data: { discount },
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteDiscount = async (req, res, next) => {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing ID parameter" });
                return;
            }
            await this.discountService.deleteDiscount(id);
            res
                .status(200)
                .json({ success: true, message: "Discount deleted successfully" });
        }
        catch (error) {
            next(error);
        }
    };
}
export default DiscountController;
//# sourceMappingURL=discount.controller.js.map