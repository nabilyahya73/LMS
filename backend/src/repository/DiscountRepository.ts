import type IDiscount from "./interfaces/IDiscount.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type {
  RowDataPacket,
  ResultSetHeader,
  PoolConnection,
  QueryResult,
} from "mysql2/promise";
import RepositoryException from "../utils/exceptions/repositoryException.js";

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

class DiscountRepository implements IRepository<IDiscount> {
  constructor() {}

  async findAll(): Promise<DiscountRow[]> {
    try {
      const [rows] = await pool.execute<DiscountRow[]>(
        `SELECT d.*, 
                COUNT(c.id) as course_count,
                GROUP_CONCAT(c.title SEPARATOR ', ') as course_titles
         FROM discounts d
         LEFT JOIN courses c ON c.discount_id = d.id
         GROUP BY d.id
         ORDER BY d.created_at DESC`,
      );
      return rows;
    } catch (error: unknown) {
      throw new RepositoryException("Failed to find all discounts", 500, error);
    }
  }

  async findById(id: string): Promise<IDiscount | null> {
    try {
      const [rows] = await pool.execute<DiscountRow[]>(
        "SELECT * FROM discounts WHERE id = ? LIMIT 1",
        [id],
      );
      return rows[0] ?? null;
    } catch (error: unknown) {
      throw new RepositoryException(
        "Failed to find discount by ID",
        500,
        error,
      );
    }
  }

  async findByCode(code: string): Promise<IDiscount | null> {
    try {
      const [rows] = await pool.execute<DiscountRow[]>(
        "SELECT * FROM discounts WHERE code = ? LIMIT 1",
        [code],
      );
      return rows[0] ?? null;
    } catch (error: unknown) {
      throw new RepositoryException(
        "Failed to find discount by code",
        500,
        error,
      );
    }
  }

  async create(item: CreateDiscountPayload): Promise<IDiscount> {
    const connection: PoolConnection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert the discount record
      await connection.execute<ResultSetHeader>(
        `INSERT INTO discounts (id, code, discount_type, value, start_date, end_date, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.code,
          item.discount_type,
          item.value,
          item.start_date || null,
          item.end_date || null,
          item.is_active,
        ],
      );

      // 2. Link courses in the courses table by setting their discount_id foreign key
      if (Array.isArray(item.course_ids) && item.course_ids.length > 0) {
        const placeholders = item.course_ids.map(() => "?").join(",");
        await connection.query<QueryResult>(
          `UPDATE courses SET discount_id = ? WHERE id IN (${placeholders})`,
          [item.id, ...item.course_ids],
        );
      }

      await connection.commit();
      return item;
    } catch (error: unknown) {
      await connection.rollback();
      const err = error as { code?: string };
      if (err.code === "ER_DUP_ENTRY") {
        throw new RepositoryException(
          "Discount code already exists.",
          400,
          error,
        );
      }
      throw new RepositoryException("Failed to create discount", 500, error);
    } finally {
      connection.release();
    }
  }

  async update(
    id: string,
    item: UpdateDiscountPayload,
  ): Promise<IDiscount | null> {
    const connection: PoolConnection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const allowedFields = [
        "code",
        "discount_type",
        "value",
        "start_date",
        "end_date",
        "is_active",
      ] as const;

      const fields = allowedFields.filter((field) => item[field] !== undefined);

      // 1. Update discount table fields if present
      if (fields.length > 0) {
        const values: (string | number | boolean | null | Date)[] = fields.map(
          (field) => item[field] as string | number | boolean | null | Date,
        );

        await connection.execute(
          `UPDATE discounts
           SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [...values, id],
        );
      }

      // 2. Sync course associations if course_ids was sent in payload
      if (item.course_ids !== undefined) {
        // Unlink all courses currently linked to this discount
        await connection.execute(
          `UPDATE courses SET discount_id = NULL WHERE discount_id = ?`,
          [id],
        );

        // Link the newly selected courses
        if (Array.isArray(item.course_ids) && item.course_ids.length > 0) {
          const placeholders = item.course_ids.map(() => "?").join(",");
          await connection.query<QueryResult>(
            `UPDATE courses SET discount_id = ? WHERE id IN (${placeholders})`,
            [id, ...item.course_ids],
          );
        }
      }

      await connection.commit();
      return this.findById(id);
    } catch (error: unknown) {
      await connection.rollback();
      const err = error as { code?: string };
      if (err.code === "ER_DUP_ENTRY") {
        throw new RepositoryException(
          "Discount code already exists.",
          400,
          error,
        );
      }
      throw new RepositoryException("Failed to update discount", 500, error);
    } finally {
      connection.release();
    }
  }

  async delete(id: string): Promise<boolean> {
    const connection: PoolConnection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Unlink courses before deleting the discount record
      await connection.execute(
        `UPDATE courses SET discount_id = NULL WHERE discount_id = ?`,
        [id],
      );

      const [result] = await connection.execute<ResultSetHeader>(
        "DELETE FROM discounts WHERE id = ?",
        [id],
      );

      await connection.commit();
      return result.affectedRows > 0;
    } catch (error: unknown) {
      await connection.rollback();
      throw new RepositoryException("Failed to delete discount", 500, error);
    } finally {
      connection.release();
    }
  }
}

export default DiscountRepository;
