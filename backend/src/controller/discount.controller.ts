import type { Request, Response, NextFunction } from "express";
import DiscountService from "../service/discount.service.js";

class DiscountController {
  constructor(private discountService: DiscountService) {}

  public getAllDiscounts = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const discounts = await this.discountService.getAllDiscounts();
      res
        .status(200)
        .json({ success: true, count: discounts.length, data: { discounts } });
    } catch (error) {
      next(error);
    }
  };

  public getDiscountById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }
      const discount = await this.discountService.getDiscountById(id);
      res.status(200).json({ success: true, data: { discount } });
    } catch (error) {
      next(error);
    }
  };

  public createDiscount = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const discount = await this.discountService.createDiscount(req.body);
      res.status(201).json({
        success: true,
        message: "Discount created successfully",
        data: { discount },
      });
    } catch (error) {
      next(error);
    }
  };

  public updateDiscount = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }
      const discount = await this.discountService.updateDiscount(id, req.body);
      res.status(200).json({
        success: true,
        message: "Discount updated successfully",
        data: { discount },
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteDiscount = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing ID parameter" });
        return;
      }
      await this.discountService.deleteDiscount(id);
      res
        .status(200)
        .json({ success: true, message: "Discount deleted successfully" });
    } catch (error) {
      next(error);
    }
  };
}

export default DiscountController;
