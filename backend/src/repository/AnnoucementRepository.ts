import { randomUUID } from "node:crypto";
import type IAnnouncement from "./interfaces/IAnnouncement.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface AnnouncementRow extends RowDataPacket, IAnnouncement {}

export class AnnouncementRepository implements IRepository<IAnnouncement> {
  async findAll(): Promise<IAnnouncement[]> {
    try {
      const [rows] = await pool.execute<AnnouncementRow[]>(
        `SELECT a.*, u.full_name as author_name 
         FROM announcements a
         JOIN users u ON a.user_id = u.id
         ORDER BY a.created_at DESC`,
      );
      return rows;
    } catch (error) {
      try {
        const [rows] = await pool.execute<AnnouncementRow[]>(
          "SELECT * FROM announcements ORDER BY created_at DESC",
        );
        return rows;
      } catch (fallbackError) {
        throw new RepositoryException(
          "Failed to find all announcements",
          500,
          error,
        );
      }
    }
  }

  async findById(id: string): Promise<IAnnouncement | null> {
    try {
      const [rows] = await pool.execute<AnnouncementRow[]>(
        "SELECT * FROM announcements WHERE id = ? LIMIT 1",
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find announcement by ID",
        500,
        error,
      );
    }
  }

  async create(item: IAnnouncement): Promise<IAnnouncement> {
    try {
      const id = item.id || randomUUID();
      // Matches the exact columns of the announcements table in lms(8).sql[cite: 2]
      await pool.execute<ResultSetHeader>(
        `INSERT INTO announcements (id, user_id, title, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [id, item.user_id, item.title, item.content],
      );
      return { id, ...item };
    } catch (error) {
      throw new RepositoryException(
        "Failed to create announcement",
        500,
        error,
      );
    }
  }

  async update(
    id: string,
    item: Partial<IAnnouncement>,
  ): Promise<IAnnouncement | null> {
    try {
      const existing = await this.findById(id);
      if (!existing) return null;

      const fields: string[] = [];
      const values: any[] = [];

      if (item.title !== undefined) {
        fields.push("title = ?");
        values.push(item.title);
      }
      if (item.content !== undefined) {
        fields.push("content = ?");
        values.push(item.content);
      }

      if (fields.length === 0) return existing;

      values.push(id);
      await pool.execute<ResultSetHeader>(
        `UPDATE announcements SET ${fields.join(", ")}, updated_at = NOW() WHERE id = ?`,
        values,
      );

      return await this.findById(id);
    } catch (error) {
      throw new RepositoryException(
        "Failed to update announcement",
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM announcements WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to delete announcement",
        500,
        error,
      );
    }
  }
}

export default AnnouncementRepository;
