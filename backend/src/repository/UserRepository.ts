import type IUser from "./interfaces/IUser.js";
import type { IPasswordResetCode } from "./interfaces/IUser.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface UserRow extends RowDataPacket, IUser {}
interface ResetCodeRow extends RowDataPacket, IPasswordResetCode {}

class UserRepository implements IRepository<IUser> {
  constructor() {}

  async findAll(): Promise<IUser[]> {
    try {
      const [rows] = await pool.execute<UserRow[]>("SELECT * FROM users");
      return rows;
    } catch (error) {
      throw new RepositoryException("Failed to find all users", 500, error);
    }
  }

  async findById(id: string): Promise<IUser | null> {
    try {
      const [rows] = await pool.execute<UserRow[]>(
        "SELECT * FROM users WHERE id = ? LIMIT 1",
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException("Failed to find user by ID", 500, error);
    }
  }

  async findByEmail(email: string): Promise<IUser | null> {
    try {
      const [rows] = await pool.execute<UserRow[]>(
        "SELECT * FROM users WHERE email = ? LIMIT 1",
        [email],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException("Failed to find user by email", 500, error);
    }
  }

  async create(item: IUser): Promise<IUser> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO users
          (id, full_name, email, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.full_name,
          item.email,
          item.password_hash,
          item.role,
          item.is_active,
        ],
      );

      return item;
    } catch (error) {
      throw new RepositoryException("Failed to create user", 500, error);
    }
  }

  async update(id: string, item: Partial<IUser>): Promise<IUser | null> {
    const allowedFields = [
      "full_name",
      "email",
      "password_hash",
      "role",
      "is_active",
    ] as const;

    const fields = allowedFields.filter((field) => item[field] !== undefined);

    if (fields.length === 0) {
      return this.findById(id);
    }

    try {
      const values: (string | number | boolean | null)[] = fields.map(
        (field) => item[field] as string | number | boolean | null,
      );

      await pool.execute(
        `UPDATE users
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`,
        [...values, id],
      );

      return this.findById(id);
    } catch (error) {
      throw new RepositoryException("Failed to update user", 500, error);
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM users WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException("Failed to delete user", 500, error);
    }
  }

  // --- PASSWORD RESET CODE METHODS ---

  async invalidateActiveResetCodes(userId: string): Promise<void> {
    try {
      await pool.execute<ResultSetHeader>(
        `UPDATE password_reset_codes
         SET used_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND used_at IS NULL`,
        [userId],
      );
    } catch (error) {
      throw new RepositoryException(
        "Failed to invalidate previous reset codes",
        500,
        error,
      );
    }
  }

  async findLatestResetCodeByUserId(
    userId: string,
  ): Promise<IPasswordResetCode | null> {
    try {
      const [rows] = await pool.execute<ResetCodeRow[]>(
        `SELECT *
         FROM password_reset_codes
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find latest reset code",
        500,
        error,
      );
    }
  }

  async findActiveResetCodeByUserId(
    userId: string,
  ): Promise<IPasswordResetCode | null> {
    try {
      const [rows] = await pool.execute<ResetCodeRow[]>(
        `SELECT *
         FROM password_reset_codes
         WHERE user_id = ? AND used_at IS NULL
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find active reset code",
        500,
        error,
      );
    }
  }

  async createPasswordResetCode(
    item: Omit<IPasswordResetCode, "created_at">,
  ): Promise<void> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO password_reset_codes
          (id, user_id, code_hash, expires_at, used_at, attempts, last_sent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.user_id,
          item.code_hash,
          item.expires_at,
          item.used_at ?? null,
          item.attempts,
          item.last_sent_at,
        ],
      );
    } catch (error) {
      throw new RepositoryException(
        "Failed to create password reset code",
        500,
        error,
      );
    }
  }

  async incrementResetCodeAttempts(id: string): Promise<void> {
    try {
      await pool.execute<ResultSetHeader>(
        `UPDATE password_reset_codes
         SET attempts = attempts + 1
         WHERE id = ?`,
        [id],
      );
    } catch (error) {
      throw new RepositoryException(
        "Failed to increment reset code attempts",
        500,
        error,
      );
    }
  }

  async markResetCodeUsed(id: string): Promise<void> {
    try {
      await pool.execute<ResultSetHeader>(
        `UPDATE password_reset_codes
         SET used_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [id],
      );
    } catch (error) {
      throw new RepositoryException(
        "Failed to mark reset code as used",
        500,
        error,
      );
    }
  }
}

export default UserRepository;
