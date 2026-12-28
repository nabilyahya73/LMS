import type { Request, Response, NextFunction } from "express";
import DiscountService from "../service/discount.service.js";
declare class DiscountController {
    private discountService;
    constructor(discountService: DiscountService);
    getAllDiscounts: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getDiscountById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createDiscount: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateDiscount: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteDiscount: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default DiscountController;
//# sourceMappingURL=discount.controller.d.ts.map