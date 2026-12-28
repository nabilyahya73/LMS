import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
class CategoryRepository {
    constructor() { }
    async findAll() {
        try {
            const [rows] = await pool.execute(`SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         GROUP BY c.id 
         ORDER BY c.created_at DESC`);
            return rows;
        }
        catch (error) {
            throw new RepositoryException("Failed to find all categories", 500, error);
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.execute(`SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         WHERE c.id = ? 
         GROUP BY c.id 
         LIMIT 1`, [id]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find category by ID", 500, error);
        }
    }
    async findByName(name) {
        try {
            const [rows] = await pool.execute(`SELECT c.*, COUNT(co.id) AS course_count 
         FROM categories c 
         LEFT JOIN courses co ON c.id = co.category_id 
         WHERE c.name = ? 
         GROUP BY c.id 
         LIMIT 1`, [name]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find category by name", 500, error);
        }
    }
    async create(item) {
        try {
            await pool.execute(`INSERT INTO categories (id, name, description, image_url) VALUES (?, ?, ?, ?)`, [item.id, item.name, item.description ?? null, item.image_url]);
            return { ...item, course_count: 0 };
        }
        catch (error) {
            throw new RepositoryException("Failed to create category", 500, error);
        }
    }
    async update(id, item) {
        const allowedFields = ["name", "description", "image_url"];
        const fields = allowedFields.filter((field) => item[field] !== undefined);
        if (fields.length === 0) {
            return this.findById(id);
        }
        try {
            const values = fields.map((field) => item[field]);
            await pool.execute(`UPDATE categories SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")} WHERE id = ?`, [...values, id]);
            return this.findById(id);
        }
        catch (error) {
            throw new RepositoryException("Failed to update category", 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM categories WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException("Failed to delete category", 500, error);
        }
    }
}
export default CategoryRepository;
//# sourceMappingURL=CategoryRepository.js.map