import type IRepository from "./interfaces/IRepository.js";
import type IPackage from "./interfaces/IPackage.js";
import type { IPackageCourseItem } from "./interfaces/IPackage.js";
declare class PackageRepository implements IRepository<IPackage> {
    findAll(): Promise<IPackage[]>;
    findPublished(): Promise<IPackage[]>;
    findById(id: string): Promise<IPackage | null>;
    findBySlug(slug: string): Promise<IPackage | null>;
    findCoursesByPackageId(packageId: string): Promise<IPackageCourseItem[]>;
    create(item: IPackage): Promise<IPackage>;
    update(id: string, item: Partial<IPackage>): Promise<IPackage | null>;
    delete(id: string): Promise<boolean>;
}
export default PackageRepository;
//# sourceMappingURL=PackageRepository.d.ts.map