import type { Request, Response } from "express";
import PackageService from "../service/package.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class PackageController {
  constructor(private packageService: PackageService) {}

  public getAllPackages = asyncHandler(async (req: Request, res: Response) => {
    const onlyPublished = req.query.published === "true";
    const packages = await this.packageService.getAllPackages(onlyPublished);

    res.status(200).json({
      success: true,
      count: packages.length,
      data: { packages },
    });
  });

  public getPackageById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id || typeof id !== "string") {
      res
        .status(400)
        .json({ success: false, message: "Invalid or missing package ID" });
      return;
    }

    const pkg = await this.packageService.getPackageById(id);
    res.status(200).json({
      success: true,
      data: { package: pkg },
    });
  });

  public getPackageBySlug = asyncHandler(
    async (req: Request, res: Response) => {
      const { slug } = req.params;
      if (!slug || typeof slug !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing package slug" });
        return;
      }

      const pkg = await this.packageService.getPackageBySlug(slug);
      res.status(200).json({
        success: true,
        data: { package: pkg },
      });
    },
  );

  public createPackage = asyncHandler(async (req: Request, res: Response) => {
    const authUser = (req as Request & { user?: { id?: string } }).user;

    const pkg = await this.packageService.createPackage({
      ...req.body,
      created_by: req.body?.created_by ?? authUser?.id ?? null,
    });

    res.status(201).json({
      success: true,
      message: "Package created successfully",
      data: { package: pkg },
    });
  });

  public updatePackage = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id || typeof id !== "string") {
      res
        .status(400)
        .json({ success: false, message: "Invalid or missing package ID" });
      return;
    }

    const pkg = await this.packageService.updatePackage(id, req.body);
    res.status(200).json({
      success: true,
      message: "Package updated successfully",
      data: { package: pkg },
    });
  });

  public deletePackage = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id || typeof id !== "string") {
      res
        .status(400)
        .json({ success: false, message: "Invalid or missing package ID" });
      return;
    }

    await this.packageService.deletePackage(id);
    res.status(200).json({
      success: true,
      message: "Package deleted successfully",
    });
  });
}

export default PackageController;
