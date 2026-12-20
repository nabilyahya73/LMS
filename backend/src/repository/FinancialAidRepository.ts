import type IFinancialAid from "./interfaces/IFinancialAid.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface FinancialAidRow extends RowDataPacket, IFinancialAid {}

class FinancialAidRepository implements IRepository<IFinancialAid> {
  constructor() {}

  async findAll(): Promise<IFinancialAid[]> {
    try {
      const [rows] = await pool.execute<FinancialAidRow[]>(
        `SELECT fa.*, u.full_name as student_name, c.title as course_title, r.full_name as reviewer_name
         FROM financial_aid fa
         JOIN users u ON fa.student_id = u.id
         JOIN courses c ON fa.course_id = c.id
         LEFT JOIN users r ON fa.reviewed_by = r.id
         ORDER BY fa.created_at DESC`,
      );
      return rows;
    } catch (error) {
      try {
        const [rows] = await pool.execute<FinancialAidRow[]>(
          "SELECT * FROM financial_aid ORDER BY created_at DESC",
        );
        return rows;
      } catch (fallbackError) {
        throw new RepositoryException(
          "Failed to find all financial aid requests",
          500,
          error,
        );
      }
    }
  }

  async findById(id: string): Promise<IFinancialAid | null> {
    try {
      const [rows] = await pool.execute<FinancialAidRow[]>(
        "SELECT * FROM financial_aid WHERE id = ? LIMIT 1",
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find financial aid request by ID",
        500,
        error,
      );
    }
  }

  async findByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Promise<IFinancialAid | null> {
    try {
      const [rows] = await pool.execute<FinancialAidRow[]>(
        "SELECT * FROM financial_aid WHERE student_id = ? AND course_id = ? LIMIT 1",
        [studentId, courseId],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find financial aid by student and course",
        500,
        error,
      );
    }
  }

  async create(item: IFinancialAid): Promise<IFinancialAid> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO financial_aid (id, student_id, course_id, reason, status, reviewed_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.student_id,
          item.course_id,
          item.reason,
          item.status,
          item.reviewed_by ?? null,
        ],
      );
      return item;
    } catch (error: any) {
      if (error.code === "ER_DUP_ENTRY") {
        throw new RepositoryException(
          "You have already submitted a financial aid request for this course.",
          400,
          error,
        );
      }
      throw new RepositoryException(
        "Failed to create financial aid request",
        500,
        error,
      );
    }
  }

  async update(
    id: string,
    item: Partial<IFinancialAid>,
  ): Promise<IFinancialAid | null> {
    const allowedFields = ["reason", "status", "reviewed_by"] as const;
    const fields = allowedFields.filter((field) => item[field] !== undefined);

    if (fields.length === 0) {
      return this.findById(id);
    }

    try {
      const values: (string | null)[] = fields.map(
        (field) => item[field] as string | null,
      );

      await pool.execute(
        `UPDATE financial_aid
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [...values, id],
      );

      return this.findById(id);
    } catch (error) {
      throw new RepositoryException(
        "Failed to update financial aid request",
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM financial_aid WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to delete financial aid request",
        500,
        error,
      );
    }
  }
}

export default FinancialAidRepository;
