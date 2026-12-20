import type { ISkill } from "./interfaces/ISkill.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface SkillRow extends RowDataPacket, ISkill {}

class SkillRepository implements IRepository<ISkill> {
  constructor() {}

  async findAll(): Promise<ISkill[]> {
    try {
      const [rows] = await pool.execute<SkillRow[]>(
        "SELECT id, name, created_at, updated_at FROM skills ORDER BY name ASC",
      );
      return rows;
    } catch (error) {
      throw new RepositoryException("Failed to find all skills", 500, error);
    }
  }

  async findById(id: string): Promise<ISkill | null> {
    try {
      const [rows] = await pool.execute<SkillRow[]>(
        "SELECT id, name, created_at, updated_at FROM skills WHERE id = ? LIMIT 1",
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException("Failed to find skill by ID", 500, error);
    }
  }

  async findByName(name: string): Promise<ISkill | null> {
    try {
      const [rows] = await pool.execute<SkillRow[]>(
        "SELECT id, name, created_at, updated_at FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1",
        [name],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException("Failed to find skill by name", 500, error);
    }
  }

  async create(item: ISkill): Promise<ISkill> {
    try {
      await pool.execute<ResultSetHeader>(
        "INSERT INTO skills (id, name) VALUES (?, ?)",
        [item.id, item.name],
      );
      return (await this.findById(item.id)) ?? item;
    } catch (error) {
      throw new RepositoryException("Failed to create skill", 500, error);
    }
  }

  async update(id: string, item: Partial<ISkill>): Promise<ISkill | null> {
    const allowedFields = ["name"] as const;
    const fields = allowedFields.filter((field) => item[field] !== undefined);

    if (fields.length === 0) {
      return this.findById(id);
    }

    try {
      const values: (string | number | boolean | null | Date)[] = fields.map(
        (field) => item[field] as string | number | boolean | null | Date,
      );

      await pool.execute(
        `UPDATE skills
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`,
        [...values, id],
      );

      return this.findById(id);
    } catch (error) {
      throw new RepositoryException("Failed to update skill", 500, error);
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM skills WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException("Failed to delete skill", 500, error);
    }
  }
}

export default SkillRepository;
