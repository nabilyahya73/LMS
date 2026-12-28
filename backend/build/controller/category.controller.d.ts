import type { Request, Response, NextFunction } from "express";
import "multer";
import CategoryService from "../service/category.service.js";
export declare class CategoryController {
    private categoryService;
    constructor(categoryService?: CategoryService);
    getAllCategories(req: Request, res: Response, next: NextFunction): Promise<void>;
    getCategoryById(req: Request, res: Response, next: NextFunction): Promise<void>;
    createCategory(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateCategory(req: Request, res: Response, next: NextFunction): Promise<void>;
    deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export default CategoryController;
//# sourceMappingURL=category.controller.d.ts.map