import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomInt, randomUUID } from "node:crypto";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
import { sendPasswordResetCodeEmail } from "../config/mailer.js";
const SALT_ROUNDS = 12;
const JWT_EXPIRES_IN = "72h";
const RESET_CODE_TTL_MS = 3 * 60 * 1000; // 3 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds cooldown between resends
const MAX_RESET_ATTEMPTS = 5;
class UserService {
    getUserRepo() {
        return RepositoryFactory.create("user");
    }
    async login(input) {
        try {
            if (typeof input?.email !== "string" ||
                typeof input?.password !== "string" ||
                !input.email.trim() ||
                !input.password) {
                throw new ServiceException("Email and password are required", 400);
            }
            const email = input.email.trim().toLowerCase();
            const user = await this.getUserRepo().findByEmail(email);
            if (!user ||
                !user.password_hash ||
                !(await bcrypt.compare(input.password, user.password_hash))) {
                throw new ServiceException("Invalid email or password", 401);
            }
            if (!user.is_active) {
                throw new ServiceException("Account is inactive", 403);
            }
            const token = this.generateToken(user);
            return {
                user: this.toPublicUser(user),
                token,
            };
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Login failed: ${error.message}`, 500);
        }
    }
    // --- FORGOT PASSWORD, RESEND & RESET WORKFLOW ---
    async forgotPassword(input) {
        try {
            if (typeof input?.email !== "string" || !input.email.trim()) {
                throw new ServiceException("Email address is required", 400);
            }
            const email = input.email.trim().toLowerCase();
            const userRepo = this.getUserRepo();
            const user = await userRepo.findByEmail(email);
            // Avoid account enumeration
            if (!user || !user.is_active) {
                return {
                    expiresInSeconds: 180,
                };
            }
            await this.issueAndSendResetCode(user, false);
            return {
                expiresInSeconds: 180,
            };
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to process forgot password request: ${error.message}`, 500);
        }
    }
    async resendResetCode(input) {
        try {
            if (typeof input?.email !== "string" || !input.email.trim()) {
                throw new ServiceException("Email address is required", 400);
            }
            const email = input.email.trim().toLowerCase();
            const userRepo = this.getUserRepo();
            const user = await userRepo.findByEmail(email);
            if (!user || !user.is_active) {
                return {
                    expiresInSeconds: 180,
                };
            }
            await this.issueAndSendResetCode(user, true);
            return {
                expiresInSeconds: 180,
            };
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to resend reset code: ${error.message}`, 500);
        }
    }
    async verifyResetCode(input) {
        try {
            const email = typeof input?.email === "string"
                ? input.email.trim().toLowerCase()
                : "";
            const code = typeof input?.code === "string" ? input.code.trim() : "";
            if (!email || !code) {
                throw new ServiceException("Email and verification code are required", 400);
            }
            const userRepo = this.getUserRepo();
            const user = await userRepo.findByEmail(email);
            if (!user || !user.is_active) {
                throw new ServiceException("Invalid or expired verification code", 400);
            }
            const activeCode = await userRepo.findActiveResetCodeByUserId(user.id);
            if (!activeCode) {
                throw new ServiceException("No active verification code found. Please request a new code.", 400);
            }
            const now = new Date();
            const expiresAt = new Date(activeCode.expires_at);
            if (expiresAt.getTime() <= now.getTime()) {
                await userRepo.markResetCodeUsed(activeCode.id);
                throw new ServiceException("Verification code has expired after 3 minutes. Please resend a new code.", 400);
            }
            if (activeCode.attempts >= MAX_RESET_ATTEMPTS) {
                await userRepo.markResetCodeUsed(activeCode.id);
                throw new ServiceException("Too many incorrect attempts. Please resend a new code.", 429);
            }
            const isMatch = await bcrypt.compare(code, activeCode.code_hash);
            if (!isMatch) {
                await userRepo.incrementResetCodeAttempts(activeCode.id);
                throw new ServiceException("Invalid verification code", 400);
            }
            return { valid: true };
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to verify reset code: ${error.message}`, 500);
        }
    }
    async resetPassword(input) {
        try {
            const email = typeof input?.email === "string"
                ? input.email.trim().toLowerCase()
                : "";
            const code = typeof input?.code === "string" ? input.code.trim() : "";
            const newPassword = typeof input?.newPassword === "string" ? input.newPassword : "";
            if (!email || !code || !newPassword) {
                throw new ServiceException("Email, verification code, and new password are required", 400);
            }
            if (newPassword.length < 6) {
                throw new ServiceException("New password must be at least 6 characters long", 400);
            }
            const userRepo = this.getUserRepo();
            const user = await userRepo.findByEmail(email);
            if (!user || !user.is_active) {
                throw new ServiceException("Invalid or expired verification code", 400);
            }
            const activeCode = await userRepo.findActiveResetCodeByUserId(user.id);
            if (!activeCode) {
                throw new ServiceException("No active verification code found. Please request a new code.", 400);
            }
            const now = new Date();
            const expiresAt = new Date(activeCode.expires_at);
            if (expiresAt.getTime() <= now.getTime()) {
                await userRepo.markResetCodeUsed(activeCode.id);
                throw new ServiceException("Verification code has expired after 3 minutes. Please resend a new code.", 400);
            }
            if (activeCode.attempts >= MAX_RESET_ATTEMPTS) {
                await userRepo.markResetCodeUsed(activeCode.id);
                throw new ServiceException("Too many incorrect attempts. Please resend a new code.", 429);
            }
            const isMatch = await bcrypt.compare(code, activeCode.code_hash);
            if (!isMatch) {
                await userRepo.incrementResetCodeAttempts(activeCode.id);
                throw new ServiceException("Invalid verification code", 400);
            }
            const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
            await userRepo.update(user.id, { password_hash });
            await userRepo.markResetCodeUsed(activeCode.id);
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to reset password: ${error.message}`, 500);
        }
    }
    async issueAndSendResetCode(user, enforceCooldown) {
        const userRepo = this.getUserRepo();
        const now = new Date();
        if (enforceCooldown) {
            const latest = await userRepo.findLatestResetCodeByUserId(user.id);
            if (latest?.last_sent_at) {
                const elapsedMs = now.getTime() - new Date(latest.last_sent_at).getTime();
                if (elapsedMs < RESEND_COOLDOWN_MS) {
                    const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
                    throw new ServiceException(`Please wait ${waitSeconds}s before resending another code`, 429);
                }
            }
        }
        const plainCode = String(randomInt(100000, 1000000));
        const codeHash = await bcrypt.hash(plainCode, 10);
        const expiresAt = new Date(now.getTime() + RESET_CODE_TTL_MS);
        await userRepo.invalidateActiveResetCodes(user.id);
        await userRepo.createPasswordResetCode({
            id: randomUUID(),
            user_id: user.id,
            code_hash: codeHash,
            expires_at: expiresAt,
            used_at: null,
            attempts: 0,
            last_sent_at: now,
        });
        await sendPasswordResetCodeEmail(user.email, user.full_name, plainCode);
    }
    // --- CRUD METHODS ---
    async getAllUsers() {
        try {
            const users = await this.getUserRepo().findAll();
            return users.map((user) => this.toPublicUser(user));
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve users: ${error.message}`, 500);
        }
    }
    async getUserById(id) {
        try {
            const user = await this.getUserRepo().findById(id);
            if (!user) {
                throw new ServiceException(`User with ID '${id}' not found`, 404);
            }
            return this.toPublicUser(user);
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve user: ${error.message}`, 500);
        }
    }
    async createStudent(input) {
        try {
            if (!input.full_name || !input.email || !input.password) {
                throw new ServiceException("Missing required fields: full_name, email, and password are required", 400);
            }
            const email = input.email.trim().toLowerCase();
            const existing = await this.getUserRepo().findByEmail(email);
            if (existing) {
                throw new ServiceException("Email is already registered", 409);
            }
            const password_hash = await bcrypt.hash(input.password, SALT_ROUNDS);
            const newStudent = {
                id: randomUUID(),
                full_name: input.full_name,
                email,
                password_hash,
                role: "STUDENT",
                is_active: input.is_active ?? true,
                created_at: new Date(),
                updated_at: new Date(),
            };
            await this.getUserRepo().create(newStudent);
            return this.toPublicUser(newStudent);
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to create student: ${error.message}`, 500);
        }
    }
    async updateUser(id, input) {
        try {
            const user = await this.getUserRepo().findById(id);
            if (!user) {
                throw new ServiceException(`User with ID '${id}' not found`, 404);
            }
            const updateData = {};
            if (input.full_name !== undefined)
                updateData.full_name = input.full_name;
            if (input.role !== undefined)
                updateData.role = input.role;
            if (input.is_active !== undefined)
                updateData.is_active = input.is_active;
            if (input.email !== undefined) {
                const email = input.email.trim().toLowerCase();
                if (email !== user.email) {
                    const existing = await this.getUserRepo().findByEmail(email);
                    if (existing) {
                        throw new ServiceException("Email is already in use by another account", 409);
                    }
                    updateData.email = email;
                }
            }
            if (input.password !== undefined && input.password.trim() !== "") {
                updateData.password_hash = await bcrypt.hash(input.password, SALT_ROUNDS);
            }
            const updatedUser = await this.getUserRepo().update(id, updateData);
            if (!updatedUser) {
                throw new ServiceException("Failed to update user", 500);
            }
            return this.toPublicUser(updatedUser);
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to update user: ${error.message}`, 500);
        }
    }
    async deleteUser(id) {
        try {
            const user = await this.getUserRepo().findById(id);
            if (!user) {
                throw new ServiceException(`User with ID '${id}' not found`, 404);
            }
            const deleted = await this.getUserRepo().delete(id);
            if (!deleted) {
                throw new ServiceException("Database failed to delete user", 500);
            }
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to delete user: ${error.message}`, 500);
        }
    }
    generateToken(user) {
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            throw new ServiceException("JWT_SECRET is not configured", 500);
        }
        return jwt.sign({
            sub: user.id,
            role: user.role,
        }, jwtSecret, { expiresIn: JWT_EXPIRES_IN });
    }
    toPublicUser(user) {
        return {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role,
            is_active: user.is_active,
            created_at: user.created_at,
        };
    }
}
export default UserService;
//# sourceMappingURL=user.service.js.map