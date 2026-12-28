import { Request, Response } from "express";
import EnrollmentService from "../service/enrollment.service.js";
export declare class EnrollmentController {
    private enrollmentService;
    constructor(enrollmentService: EnrollmentService);
    getAllEnrollments: (_req: Request, res: Response) => Promise<void>;
    getMyEnrollments: (req: Request & {
        user?: {
            id?: string;
        };
    }, res: Response) => Promise<void>;
    getEnrollmentById: (req: Request, res: Response) => Promise<void>;
    createEnrollment: (req: Request, res: Response) => Promise<void>;
    deleteEnrollment: (req: Request, res: Response) => Promise<void>;
}
export default EnrollmentController;
//# sourceMappingURL=enrollment.controller.d.ts.map