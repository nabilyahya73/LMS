import type { Request, Response, NextFunction } from "express";
import "multer"; // Enables global augmentation so req.file is recognized automatically
import CategoryService from "../service/category.service.js";

export class CategoryController {
  private categoryService: CategoryService;

  constructor(categoryService: CategoryService = new CategoryService()) {
    this.categoryService = categoryService;
  }

  async getAllCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const categories = await this.categoryService.getAllCategories();
      res.status(200).json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  }

  async getCategoryById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing category ID" });
        return;
      }

      const category = await this.categoryService.getCategoryById(id);
      res.status(200).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }

  async createCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      // req.file is now natively recognized thanks to import "multer";
      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;

      const category = await this.categoryService.createCategory(
        req.body,
        file,
      );
      res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing category ID" });
        return;
      }

      const file = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
          }
        : undefined;

      const category = await this.categoryService.updateCategory(
        id,
        req.body,
        file,
      );
      res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing category ID" });
        return;
      }

      await this.categoryService.deleteCategory(id);
      res.status(200).json({
        success: true,
        message: "Category deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default CategoryController;
