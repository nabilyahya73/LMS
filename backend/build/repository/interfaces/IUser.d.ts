export default interface IUser {
    id: string;
    full_name: string;
    email: string;
    password_hash: string;
    role: "ADMIN" | "STUDENT" | "TEACHER";
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface IPasswordResetCode {
    id: string;
    user_id: string;
    code_hash: string;
    expires_at: Date | string;
    used_at?: Date | string | null;
    attempts: number;
    last_sent_at: Date | string;
    created_at?: Date | string;
}
export interface ICreateStudentDto {
    full_name: string;
    email: string;
    password: string;
    is_active?: boolean;
}
export interface IAdminCreateUserDto {
    full_name: string;
    email: string;
    password: string;
    role: "ADMIN" | "STUDENT" | "TEACHER";
    is_active?: boolean;
}
export interface IAdminUpdateUserDto {
    full_name?: string;
    email?: string;
    password?: string;
    role?: "ADMIN" | "STUDENT" | "TEACHER";
    is_active?: boolean;
}
//# sourceMappingURL=IUser.d.ts.map