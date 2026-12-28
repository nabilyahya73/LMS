import type IDiscount from "./interfaces/IDiscount.js";
import type IRepository from "./interfaces/IRepository.js";
import type { RowDataPacket } from "mysql2/promise";
interface DiscountRow extends RowDataPacket, IDiscount {
    course_count?: number;
    course_titles?: string;
}
interface CreateDiscountPayload extends IDiscount {
    course_ids?: string[];
}
interface UpdateDiscountPayload extends Partial<IDiscount> {
    course_ids?: string[];
}
declare class DiscountRepository implements IRepository<IDiscount> {
    constructor();
    findAll(): Promise<DiscountRow[]>;
    findById(id: string): Promise<IDiscount | null>;
    findByCode(code: string): Promise<IDiscount | null>;
    create(item: CreateDiscountPayload): Promise<IDiscount>;
    update(id: string, item: UpdateDiscountPayload): Promise<IDiscount | null>;
    delete(id: string): Promise<boolean>;
}
export default DiscountRepository;
//# sourceMappingURL=DiscountRepository.d.ts.map