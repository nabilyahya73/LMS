import type { Request, Response, NextFunction, RequestHandler } from "express";
type AsyncControllerFn = (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const asyncHandler: (fn: AsyncControllerFn) => RequestHandler;
export {};
//# sourceMappingURL=asyncHandler.d.ts.map