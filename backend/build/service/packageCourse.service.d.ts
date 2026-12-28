import type IPackageCourse from "../repository/interfaces/IPackageCourse.js";
import type { IAssignPackageCourseDto } from "../repository/interfaces/IPackageCourse.js";
declare class PackageCourseService {
    private packageRepo;
    private packageCourseRepo;
    getCoursesInPackage(packageId: string): Promise<import("../repository/interfaces/IPackage.js").IPackageCourseItem[]>;
    addCourseToPackage(input: IAssignPackageCourseDto): Promise<IPackageCourse>;
    updateCoursePosition(packageId: string, courseId: string, position: number): Promise<IPackageCourse>;
    syncPackageCourses(packageId: string, courseIds: string[]): Promise<import("../repository/interfaces/IPackage.js").IPackageCourseItem[]>;
    removeCourseFromPackage(packageId: string, courseId: string): Promise<boolean>;
}
export default PackageCourseService;
//# sourceMappingURL=packageCourse.service.d.ts.map