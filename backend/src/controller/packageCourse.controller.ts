import type { Request, Response } from "express";
import PackageCourseService from "../service/packageCourse.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function getParamString(value: string | string[] | undefined): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    const trimmed = value[0].trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

class PackageCourseController {
  constructor(private packageCourseService: PackageCourseService) {}

  public getCoursesInPackage = asyncHandler(
    async (req: Request, res: Response) => {
      const packageId = getParamString(req.params.packageId);
      if (!packageId) {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing packageId" });
        return;
      }

      const courses =
        await this.packageCourseService.getCoursesInPackage(packageId);

      res.status(200).json({
        success: true,
        count: courses.length,
        data: { courses },
      });
    },
  );

  public addCourseToPackage = asyncHandler(
    async (req: Request, res: Response) => {
      const packageId =
        getParamString(req.params.packageId) ||
        getParamString(req.body?.package_id);

      if (!packageId) {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing packageId" });
        return;
      }

      const courseId = getParamString(req.body?.course_id);
      if (!courseId) {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing course_id" });
        return;
      }

      const rawPosition = req.body?.position;
      const parsedPosition =
        rawPosition !== undefined && rawPosition !== null && rawPosition !== ""
          ? Number(rawPosition)
          : undefined;

      const payload =
        parsedPosition !== undefined && !Number.isNaN(parsedPosition)
          ? {
              package_id: packageId,
              course_id: courseId,
              position: parsedPosition,
            }
          : {
              package_id: packageId,
              course_id: courseId,
            };

      const item = await this.packageCourseService.addCourseToPackage(payload);

      res.status(201).json({
        success: true,
        message: "Course added to package successfully",
        data: { packageCourse: item },
      });
    },
  );

  public syncPackageCourses = asyncHandler(
    async (req: Request, res: Response) => {
      const packageId = getParamString(req.params.packageId);
      if (!packageId) {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing packageId" });
        return;
      }

      const { course_ids } = req.body ?? {};
      const courses = await this.packageCourseService.syncPackageCourses(
        packageId,
        course_ids,
      );

      res.status(200).json({
        success: true,
        message: "Package courses updated successfully",
        data: { courses },
      });
    },
  );

  public updateCoursePosition = asyncHandler(
    async (req: Request, res: Response) => {
      const packageId = getParamString(req.params.packageId);
      const courseId = getParamString(req.params.courseId);

      if (!packageId || !courseId) {
        res.status(400).json({
          success: false,
          message: "packageId and courseId parameters are required",
        });
        return;
      }

      const { position } = req.body ?? {};
      const updated = await this.packageCourseService.updateCoursePosition(
        packageId,
        courseId,
        Number(position),
      );

      res.status(200).json({
        success: true,
        message: "Course position updated successfully",
        data: { packageCourse: updated },
      });
    },
  );

  public removeCourseFromPackage = asyncHandler(
    async (req: Request, res: Response) => {
      const packageId = getParamString(req.params.packageId);
      const courseId = getParamString(req.params.courseId);

      if (!packageId || !courseId) {
        res.status(400).json({
          success: false,
          message: "packageId and courseId parameters are required",
        });
        return;
      }

      await this.packageCourseService.removeCourseFromPackage(
        packageId,
        courseId,
      );

      res.status(200).json({
        success: true,
        message: "Course removed from package successfully",
      });
    },
  );
}

export default PackageCourseController;
