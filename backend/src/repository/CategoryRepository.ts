import type { ICategory } from "./interfaces/ICategory.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface CategoryRow extends RowDataPacket, ICategory {
  course_count?: number;
}

class CategoryRepository implements IRepository<ICategory> {
  constructor() {}

  async findAll(): Promise<ICategory[]> {
    try {
      const [rows] = await pool.execute<CategoryRow[]>(
        `SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         GROUP BY c.id 
         ORDER BY c.created_at DESC`,
      );
      return rows;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find all categories",
        500,
        error,
      );
    }
  }

  async findById(id: string): Promise<ICategory | null> {
    try {
      const [rows] = await pool.execute<CategoryRow[]>(
        `SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         WHERE c.id = ? 
         GROUP BY c.id 
         LIMIT 1`,
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find category by ID",
        500,
        error,
      );
    }
  }

  async findByName(name: string): Promise<ICategory | null> {
    try {
      const [rows] = await pool.execute<CategoryRow[]>(
        `SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         WHERE c.name = ? 
         GROUP BY c.id 
         LIMIT 1`,
        [name],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find category by name",
        500,
        error,
      );
    }
  }

  async create(item: ICategory): Promise<ICategory> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO categories (id, name, description, image_url) VALUES (?, ?, ?, ?)`,
        [item.id, item.name, item.description ?? null, item.image_url],
      );
      return { ...item, course_count: 0 };
    } catch (error) {
      throw new RepositoryException("Failed to create category", 500, error);
    }
  }

  async update(
    id: string,
    item: Partial<ICategory>,
  ): Promise<ICategory | null> {
    const allowedFields = ["name", "description", "image_url"] as const;
    const fields = allowedFields.filter((field) => item[field] !== undefined);

    if (fields.length === 0) {
      return this.findById(id);
    }

    try {
      const values: (string | null | Date)[] = fields.map(
        (field) => item[field] as string | null | Date,
      );

      await pool.execute(
        `UPDATE categories SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")} WHERE id = ?`,
        [...values, id],
      );

      return this.findById(id);
    } catch (error) {
      throw new RepositoryException("Failed to update category", 500, error);
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM categories WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException("Failed to delete category", 500, error);
    }
  }
}

export default CategoryRepository;
