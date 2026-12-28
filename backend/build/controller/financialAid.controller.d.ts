import type { Request, Response, NextFunction } from "express";
import FinancialAidService from "../service/financialAid.service";
declare class FinancialAidController {
    private financialAidService;
    constructor(financialAidService: FinancialAidService);
    getAllRequests: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getRequestById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createRequest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    reviewRequest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteRequest: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default FinancialAidController;
//# sourceMappingURL=financialAid.controller.d.ts.map