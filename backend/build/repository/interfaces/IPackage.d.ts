export type PackageStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
export interface IPackageCourseItem {
    course_id: string;
    title: string;
    slug: string;
    description: string;
    thumbnail_url: string | null;
    price: number;
    status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
    position: number;
    added_at: Date;
}
export default interface IPackage {
    id: string;
    created_by: string | null;
    discount_id: string | null;
    title: string;
    slug: string;
    description: string;
    thumbnail_url: string | null;
    price: number;
    status: PackageStatus;
    created_at: Date;
    updated_at: Date;
    courses?: IPackageCourseItem[];
}
export interface ICreatePackageDto {
    created_by?: string | null;
    discount_id?: string | null;
    title: string;
    slug?: string;
    description: string;
    thumbnail_url?: string | null;
    price?: number;
    status?: PackageStatus;
    course_ids?: string[];
}
export interface IUpdatePackageDto {
    discount_id?: string | null;
    title?: string;
    slug?: string;
    description?: string;
    thumbnail_url?: string | null;
    price?: number;
    status?: PackageStatus;
    course_ids?: string[];
}
//# sourceMappingURL=IPackage.d.ts.map