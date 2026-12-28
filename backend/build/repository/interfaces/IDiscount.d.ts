export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";
export default interface IDiscount {
    id: string;
    code: string;
    discount_type: DiscountType;
    value: number;
    start_date?: Date | string | null;
    end_date?: Date | string | null;
    is_active: boolean | number;
    created_at: Date | string;
    updated_at: Date | string;
}
export interface IDiscountWithCourses extends IDiscount {
    course_count?: number;
    course_titles?: string | null;
    course_ids?: string[];
}
export interface ICreateDiscountDto {
    code: string;
    discount_type: DiscountType;
    value: number;
    start_date?: string | null;
    end_date?: string | null;
    is_active?: boolean;
    course_ids?: string[];
}
export interface IUpdateDiscountDto {
    code?: string;
    discount_type?: DiscountType;
    value?: number;
    start_date?: string | null;
    end_date?: string | null;
    is_active?: boolean;
    course_ids?: string[];
}
//# sourceMappingURL=IDiscount.d.ts.map