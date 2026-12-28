export interface IInstructorProfile {
    id: string;
    user_id: string;
    full_name: string;
    email: string;
    role: "TEACHER";
    is_active: boolean;
    bio: string | null;
    profile_image: string | null;
    created_at: Date;
    updated_at: Date;
}
export interface ICreateInstructorDto {
    full_name: string;
    email: string;
    password: string;
    bio?: string | null;
    profile_image?: string | null;
}
export interface IUpdateInstructorDto {
    full_name?: string;
    email?: string;
    password?: string;
    bio?: string | null;
    profile_image?: string | null;
    is_active?: boolean;
}
//# sourceMappingURL=IInstructor.d.ts.map