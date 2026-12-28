import type IPackage from "../repository/interfaces/IPackage.js";
import type { ICreatePackageDto, IUpdatePackageDto } from "../repository/interfaces/IPackage.js";
declare class PackageService {
    private packageRepo;
    private packageCourseRepo;
    getAllPackages(onlyPublished?: boolean): Promise<IPackage[]>;
    getPackageById(id: string): Promise<IPackage>;
    getPackageBySlug(slug: string): Promise<IPackage>;
    createPackage(input: ICreatePackageDto): Promise<IPackage>;
    updatePackage(id: string, input: IUpdatePackageDto): Promise<IPackage>;
    deletePackage(id: string): Promise<boolean>;
}
export default PackageService;
//# sourceMappingURL=package.service.d.ts.map