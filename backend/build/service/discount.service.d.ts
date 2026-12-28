import type IDiscount from "../repository/interfaces/IDiscount.js";
import type { IDiscountWithCourses } from "../repository/interfaces/IDiscount.js";
interface CreateDiscountInput extends Partial<IDiscount> {
    code?: string;
    value?: number;
    discount_type?: "PERCENTAGE" | "FIXED_AMOUNT";
    start_date?: string | Date | null;
    end_date?: string | Date | null;
    is_active?: boolean;
    course_ids?: string[];
}
interface UpdateDiscountInput extends Partial<IDiscount> {
    code?: string;
    course_ids?: string[];
}
declare class DiscountService {
    getAllDiscounts(): Promise<IDiscountWithCourses[]>;
    getDiscountById(id: string): Promise<IDiscount>;
    createDiscount(input: CreateDiscountInput): Promise<IDiscount>;
    updateDiscount(id: string, input: UpdateDiscountInput): Promise<IDiscount>;
    deleteDiscount(id: string): Promise<boolean>;
}
export default DiscountService;
//# sourceMappingURL=discount.service.d.ts.map