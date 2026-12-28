import type { ICategory, ICreateCategory, IUpdateCategory } from "../repository/interfaces/ICategory.js";
export declare class CategoryService {
    private uploadImageToR2;
    private deleteImageFromR2;
    getAllCategories(): Promise<ICategory[]>;
    getCategoryById(id: string): Promise<ICategory>;
    createCategory(data: ICreateCategory, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ICategory>;
    updateCategory(id: string, data: IUpdateCategory, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<ICategory>;
    deleteCategory(id: string): Promise<boolean>;
}
export default CategoryService;
//# sourceMappingURL=category.service.d.ts.map