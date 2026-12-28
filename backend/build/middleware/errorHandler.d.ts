import type { Request, Response, NextFunction } from "express";
interface AppError extends Error {
    statusCode?: number;
    status?: number;
    originalError?: unknown;
}
export declare const errorHandler: (err: AppError, _req: Request, res: Response, _next: NextFunction) => void;
export {};
//# sourceMappingURL=errorHandler.d.ts.map