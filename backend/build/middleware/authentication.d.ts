import type { Request, Response, NextFunction } from "express";
declare global {
    namespace Express {
        interface Request {
            user?: any;
        }
    }
}
export default function authenticationMiddleware(req: Request, res: Response, next: NextFunction): Promise<void>;
//# sourceMappingURL=authentication.d.ts.map