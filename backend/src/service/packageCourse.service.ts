import type IPackageCourse from "../repository/interfaces/IPackageCourse.js";
import type { IAssignPackageCourseDto } from "../repository/interfaces/IPackageCourse.js";
import PackageRepository from "../repository/PackageRepository.js";
import PackageCourseRepository from "../repository/PackageCourseRepository.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

class PackageCourseService {
  private packageRepo = new PackageRepository();
  private packageCourseRepo = new PackageCourseRepository();

  async getCoursesInPackage(packageId: string) {
    try {
      const pkg = await this.packageRepo.findById(packageId);
      if (!pkg) {
        throw new ServiceException(
          `Package with ID '${packageId}' not found`,
          404,
        );
      }

      return this.packageRepo.findCoursesByPackageId(packageId);
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to fetch package courses: ${error.message}`,
        500,
      );
    }
  }

  async addCourseToPackage(
    input: IAssignPackageCourseDto,
  ): Promise<IPackageCourse> {
    try {
      if (!input.package_id || !input.course_id) {
        throw new ServiceException(
          "package_id and course_id are required",
          400,
        );
      }

      const pkg = await this.packageRepo.findById(input.package_id);
      if (!pkg) {
        throw new ServiceException(
          `Package with ID '${input.package_id}' not found`,
          404,
        );
      }

      const existing = await this.packageCourseRepo.findByPackageAndCourse(
        input.package_id,
        input.course_id,
      );
      if (existing) {
        throw new ServiceException(
          "Course is already included in this package",
          409,
        );
      }

      const currentCourses = await this.packageCourseRepo.findByPackageId(
        input.package_id,
      );
      const position =
        typeof input.position === "number" && input.position > 0
          ? input.position
          : currentCourses.length + 1;

      return this.packageCourseRepo.create({
        id: `${input.package_id}:${input.course_id}`,
        package_id: input.package_id,
        course_id: input.course_id,
        position,
        added_at: new Date(),
      });
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to add course to package: ${error.message}`,
        500,
      );
    }
  }

  async updateCoursePosition(
    packageId: string,
    courseId: string,
    position: number,
  ): Promise<IPackageCourse> {
    try {
      if (typeof position !== "number" || position < 1) {
        throw new ServiceException("Position must be a positive integer", 400);
      }

      const existing = await this.packageCourseRepo.findByPackageAndCourse(
        packageId,
        courseId,
      );
      if (!existing) {
        throw new ServiceException(
          "Course is not assigned to this package",
          404,
        );
      }

      const updated = await this.packageCourseRepo.update(
        `${packageId}:${courseId}`,
        { position },
      );
      if (!updated) {
        throw new ServiceException("Failed to update course position", 500);
      }

      return updated;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to update package course position: ${error.message}`,
        500,
      );
    }
  }

  async syncPackageCourses(packageId: string, courseIds: string[]) {
    try {
      const pkg = await this.packageRepo.findById(packageId);
      if (!pkg) {
        throw new ServiceException(
          `Package with ID '${packageId}' not found`,
          404,
        );
      }

      if (!Array.isArray(courseIds)) {
        throw new ServiceException("course_ids must be an array", 400);
      }

      await this.packageCourseRepo.replacePackageCourses(packageId, courseIds);
      return this.packageRepo.findCoursesByPackageId(packageId);
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to sync package courses: ${error.message}`,
        500,
      );
    }
  }

  async removeCourseFromPackage(
    packageId: string,
    courseId: string,
  ): Promise<boolean> {
    try {
      const existing = await this.packageCourseRepo.findByPackageAndCourse(
        packageId,
        courseId,
      );
      if (!existing) {
        throw new ServiceException(
          "Course is not assigned to this package",
          404,
        );
      }

      const removed = await this.packageCourseRepo.removeCourseFromPackage(
        packageId,
        courseId,
      );
      if (!removed) {
        throw new ServiceException("Failed to remove course from package", 500);
      }

      return true;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to remove course from package: ${error.message}`,
        500,
      );
    }
  }
}

export default PackageCourseService;
