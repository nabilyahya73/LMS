export interface ICourse {
    id: string;
    category_id: string;
    discount_id?: string | null;
    title: string;
    slug: string;
    description?: string | null;
    thumbnail_url?: string | null;
    price: number | string;
    status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
    created_at?: Date | string;
    updated_at?: Date | string;
    discount_code?: string | null;
    discount_type?: "PERCENTAGE" | "FIXED_AMOUNT" | null;
    discount_value?: number | string | null;
}
export interface ICreateCourse {
    category_id: string;
    discount_id?: string | null;
    title: string;
    slug: string;
    description?: string | null;
    thumbnail_url?: string | null;
    price: number | string;
    status?: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
}
export interface IUpdateCourse {
    category_id?: string;
    discount_id?: string | null;
    title?: string;
    slug?: string;
    description?: string | null;
    thumbnail_url?: string | null;
    price?: number | string;
    status?: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
}
//# sourceMappingURL=ICourse.d.ts.map