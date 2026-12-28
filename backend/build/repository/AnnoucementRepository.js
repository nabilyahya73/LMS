import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
export class AnnouncementRepository {
    async findAll() {
        try {
            const [rows] = await pool.execute(`SELECT a.*, u.full_name as author_name 
         FROM announcements a
         JOIN users u ON a.user_id = u.id
         ORDER BY a.created_at DESC`);
            return rows;
        }
        catch (error) {
            try {
                const [rows] = await pool.execute("SELECT * FROM announcements ORDER BY created_at DESC");
                return rows;
            }
            catch (fallbackError) {
                throw new RepositoryException("Failed to find all announcements", 500, error);
            }
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.execute("SELECT * FROM announcements WHERE id = ? LIMIT 1", [id]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find announcement by ID", 500, error);
        }
    }
    async create(item) {
        try {
            const id = item.id || randomUUID();
            // Matches the exact columns of the announcements table in lms(8).sql[cite: 2]
            await pool.execute(`INSERT INTO announcements (id, user_id, title, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`, [id, item.user_id, item.title, item.content]);
            return { id, ...item };
        }
        catch (error) {
            throw new RepositoryException("Failed to create announcement", 500, error);
        }
    }
    async update(id, item) {
        try {
            const existing = await this.findById(id);
            if (!existing)
                return null;
            const fields = [];
            const values = [];
            if (item.title !== undefined) {
                fields.push("title = ?");
                values.push(item.title);
            }
            if (item.content !== undefined) {
                fields.push("content = ?");
                values.push(item.content);
            }
            if (fields.length === 0)
                return existing;
            values.push(id);
            await pool.execute(`UPDATE announcements SET ${fields.join(", ")}, updated_at = NOW() WHERE id = ?`, values);
            return await this.findById(id);
        }
        catch (error) {
            throw new RepositoryException("Failed to update announcement", 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM announcements WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException("Failed to delete announcement", 500, error);
        }
    }
}
export default AnnouncementRepository;
//# sourceMappingURL=AnnoucementRepository.js.map