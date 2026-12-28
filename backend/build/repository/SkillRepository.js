import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
class SkillRepository {
    constructor() { }
    async findAll() {
        try {
            const [rows] = await pool.execute("SELECT id, name, created_at, updated_at FROM skills ORDER BY name ASC");
            return rows;
        }
        catch (error) {
            throw new RepositoryException("Failed to find all skills", 500, error);
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.execute("SELECT id, name, created_at, updated_at FROM skills WHERE id = ? LIMIT 1", [id]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find skill by ID", 500, error);
        }
    }
    async findByName(name) {
        try {
            const [rows] = await pool.execute("SELECT id, name, created_at, updated_at FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1", [name]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find skill by name", 500, error);
        }
    }
    async create(item) {
        try {
            await pool.execute("INSERT INTO skills (id, name) VALUES (?, ?)", [item.id, item.name]);
            return (await this.findById(item.id)) ?? item;
        }
        catch (error) {
            throw new RepositoryException("Failed to create skill", 500, error);
        }
    }
    async update(id, item) {
        const allowedFields = ["name"];
        const fields = allowedFields.filter((field) => item[field] !== undefined);
        if (fields.length === 0) {
            return this.findById(id);
        }
        try {
            const values = fields.map((field) => item[field]);
            await pool.execute(`UPDATE skills
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`, [...values, id]);
            return this.findById(id);
        }
        catch (error) {
            throw new RepositoryException("Failed to update skill", 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM skills WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException("Failed to delete skill", 500, error);
        }
    }
}
export default SkillRepository;
//# sourceMappingURL=SkillRepository.js.map