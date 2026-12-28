import type IUser from "./interfaces/IUser.js";
import type { IPasswordResetCode } from "./interfaces/IUser.js";
import type IRepository from "./interfaces/IRepository.js";
declare class UserRepository implements IRepository<IUser> {
    constructor();
    findAll(): Promise<IUser[]>;
    findById(id: string): Promise<IUser | null>;
    findByEmail(email: string): Promise<IUser | null>;
    create(item: IUser): Promise<IUser>;
    update(id: string, item: Partial<IUser>): Promise<IUser | null>;
    delete(id: string): Promise<boolean>;
    invalidateActiveResetCodes(userId: string): Promise<void>;
    findLatestResetCodeByUserId(userId: string): Promise<IPasswordResetCode | null>;
    findActiveResetCodeByUserId(userId: string): Promise<IPasswordResetCode | null>;
    createPasswordResetCode(item: Omit<IPasswordResetCode, "created_at">): Promise<void>;
    incrementResetCodeAttempts(id: string): Promise<void>;
    markResetCodeUsed(id: string): Promise<void>;
}
export default UserRepository;
//# sourceMappingURL=UserRepository.d.ts.map