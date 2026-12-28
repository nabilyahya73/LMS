import type { Request, Response, NextFunction } from "express";
import type EnrollmentRequestService from "../service/enrollmentRequest.service.js";
declare class EnrollmentRequestController {
    private readonly enrollmentRequestService;
    constructor(enrollmentRequestService: EnrollmentRequestService);
    create: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getAll: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    approve: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    reject: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
export default EnrollmentRequestController;
//# sourceMappingURL=enrollmentRequest.controller.d.ts.map