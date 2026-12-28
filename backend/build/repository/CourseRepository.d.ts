import type { ICourse } from "./interfaces/ICourse.js";
import type IRepository from "./interfaces/IRepository.js";
declare class CourseRepository implements IRepository<ICourse> {
    constructor();
    findAll(): Promise<ICourse[]>;
    findById(id: string): Promise<ICourse | null>;
    findBySlug(slug: string): Promise<ICourse | null>;
    create(item: ICourse): Promise<ICourse>;
    update(id: string, item: Partial<ICourse>): Promise<ICourse | null>;
    delete(id: string): Promise<boolean>;
}
export default CourseRepository;
//# sourceMappingURL=CourseRepository.d.ts.map