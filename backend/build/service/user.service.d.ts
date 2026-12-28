import type { ICreateStudentDto, IAdminUpdateUserDto } from "../repository/interfaces/IUser.js";
type LoginInput = {
    email: string;
    password: string;
};
type ForgotPasswordInput = {
    email: string;
};
type VerifyResetCodeInput = {
    email: string;
    code: string;
};
type ResetPasswordInput = {
    email: string;
    code: string;
    newPassword: string;
};
declare class UserService {
    private getUserRepo;
    login(input: LoginInput): Promise<{
        user: {
            id: string;
            full_name: string;
            email: string;
            role: "ADMIN" | "STUDENT" | "TEACHER";
            is_active: boolean;
            created_at: Date;
        };
        token: string;
    }>;
    forgotPassword(input: ForgotPasswordInput): Promise<{
        expiresInSeconds: number;
    }>;
    resendResetCode(input: ForgotPasswordInput): Promise<{
        expiresInSeconds: number;
    }>;
    verifyResetCode(input: VerifyResetCodeInput): Promise<{
        valid: boolean;
    }>;
    resetPassword(input: ResetPasswordInput): Promise<boolean>;
    private issueAndSendResetCode;
    getAllUsers(): Promise<{
        id: string;
        full_name: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER";
        is_active: boolean;
        created_at: Date;
    }[]>;
    getUserById(id: string): Promise<{
        id: string;
        full_name: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER";
        is_active: boolean;
        created_at: Date;
    }>;
    createStudent(input: ICreateStudentDto): Promise<{
        id: string;
        full_name: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER";
        is_active: boolean;
        created_at: Date;
    }>;
    updateUser(id: string, input: IAdminUpdateUserDto): Promise<{
        id: string;
        full_name: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER";
        is_active: boolean;
        created_at: Date;
    }>;
    deleteUser(id: string): Promise<boolean>;
    private generateToken;
    private toPublicUser;
}
export default UserService;
//# sourceMappingURL=user.service.d.ts.map