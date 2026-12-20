import type { Request, Response, NextFunction } from "express";

export const studentOnlyMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized user. Please log in.",
      });
      return;
    }

    if (user.role !== "STUDENT") {
      res.status(403).json({
        success: false,
        message: "Access denied. Student privileges required.",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export default studentOnlyMiddleware;
