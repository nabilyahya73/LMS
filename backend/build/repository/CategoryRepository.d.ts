import type { ICategory } from "./interfaces/ICategory.js";
import type IRepository from "./interfaces/IRepository.js";
declare class CategoryRepository implements IRepository<ICategory> {
    constructor();
    findAll(): Promise<ICategory[]>;
    findById(id: string): Promise<ICategory | null>;
    findByName(name: string): Promise<ICategory | null>;
    create(item: ICategory): Promise<ICategory>;
    update(id: string, item: Partial<ICategory>): Promise<ICategory | null>;
    delete(id: string): Promise<boolean>;
}
export default CategoryRepository;
//# sourceMappingURL=CategoryRepository.d.ts.map