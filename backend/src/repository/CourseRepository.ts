import type { ICourse } from "./interfaces/ICourse.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface CourseRow extends RowDataPacket, ICourse {}

class CourseRepository implements IRepository<ICourse> {
  constructor() {}

  async findAll(): Promise<ICourse[]> {
    try {
      const [rows] = await pool.execute<CourseRow[]>(`
        SELECT c.*, d.code as discount_code, d.discount_type, d.value as discount_value 
        FROM courses c 
        LEFT JOIN discounts d ON c.discount_id = d.id
      `);
      return rows;
    } catch (error) {
      try {
        const [rows] = await pool.execute<CourseRow[]>("SELECT * FROM courses");
        return rows;
      } catch (fallbackError) {
        throw new RepositoryException("Failed to find all courses", 500, error);
      }
    }
  }

  async findById(id: string): Promise<ICourse | null> {
    try {
      const [rows] = await pool.execute<CourseRow[]>(
        `SELECT c.*, d.code as discount_code, d.discount_type, d.value as discount_value 
         FROM courses c 
         LEFT JOIN discounts d ON c.discount_id = d.id 
         WHERE c.id = ? LIMIT 1`,
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException("Failed to find course by ID", 500, error);
    }
  }

  async findBySlug(slug: string): Promise<ICourse | null> {
    try {
      const [rows] = await pool.execute<CourseRow[]>(
        `SELECT c.*, d.code as discount_code, d.discount_type, d.value as discount_value 
         FROM courses c 
         LEFT JOIN discounts d ON c.discount_id = d.id 
         WHERE c.slug = ? LIMIT 1`,
        [slug],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find course by slug",
        500,
        error,
      );
    }
  }

  async create(item: ICourse): Promise<ICourse> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO courses
          (id, category_id, discount_id, title, slug, description, thumbnail_url, price, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.category_id,
          item.discount_id ?? null,
          item.title,
          item.slug,
          item.description ?? null,
          item.thumbnail_url ?? null,
          item.price,
          item.status,
        ],
      );
      return item;
    } catch (error) {
      throw new RepositoryException("Failed to create course", 500, error);
    }
  }

  async update(id: string, item: Partial<ICourse>): Promise<ICourse | null> {
    const allowedFields = [
      "category_id",
      "discount_id",
      "title",
      "slug",
      "description",
      "thumbnail_url",
      "price",
      "status",
    ] as const;

    const fields = allowedFields.filter((field) => item[field] !== undefined);
    if (fields.length === 0) return this.findById(id);

    try {
      const values: (string | number | boolean | null | Date)[] = fields.map(
        (field) => item[field] as string | number | boolean | null | Date,
      );

      await pool.execute(
        `UPDATE courses
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`,
        [...values, id],
      );

      return this.findById(id);
    } catch (error) {
      throw new RepositoryException("Failed to update course", 500, error);
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM courses WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException("Failed to delete course", 500, error);
    }
  }
}

export default CourseRepository;
