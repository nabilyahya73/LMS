import type IRepository from "./interfaces/IRepository.js";
import type IPackageCourse from "./interfaces/IPackageCourse.js";
declare class PackageCourseRepository implements IRepository<IPackageCourse> {
    private toEntity;
    findAll(): Promise<IPackageCourse[]>;
    findById(id: string): Promise<IPackageCourse | null>;
    findByPackageAndCourse(packageId: string, courseId: string): Promise<IPackageCourse | null>;
    findByPackageId(packageId: string): Promise<IPackageCourse[]>;
    create(item: IPackageCourse): Promise<IPackageCourse>;
    update(id: string, item: Partial<IPackageCourse>): Promise<IPackageCourse | null>;
    delete(id: string): Promise<boolean>;
    removeCourseFromPackage(packageId: string, courseId: string): Promise<boolean>;
    replacePackageCourses(packageId: string, courseIds: string[]): Promise<void>;
}
export default PackageCourseRepository;
//# sourceMappingURL=PackageCourseRepository.d.ts.map