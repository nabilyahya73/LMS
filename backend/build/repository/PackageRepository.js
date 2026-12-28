import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
class PackageRepository {
    async findAll() {
        try {
            const [rows] = await pool.execute("SELECT * FROM packages ORDER BY created_at DESC");
            return rows;
        }
        catch (error) {
            throw new RepositoryException("Failed to find all packages", 500, error);
        }
    }
    async findPublished() {
        try {
            const [rows] = await pool.execute("SELECT * FROM packages WHERE status = 'PUBLISHED' ORDER BY created_at DESC");
            return rows;
        }
        catch (error) {
            throw new RepositoryException("Failed to find published packages", 500, error);
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.execute("SELECT * FROM packages WHERE id = ? LIMIT 1", [id]);
            if (!rows[0])
                return null;
            const courses = await this.findCoursesByPackageId(id);
            return {
                ...rows[0],
                courses,
            };
        }
        catch (error) {
            throw new RepositoryException("Failed to find package by ID", 500, error);
        }
    }
    async findBySlug(slug) {
        try {
            const [rows] = await pool.execute("SELECT * FROM packages WHERE slug = ? LIMIT 1", [slug]);
            if (!rows[0])
                return null;
            const courses = await this.findCoursesByPackageId(rows[0].id);
            return {
                ...rows[0],
                courses,
            };
        }
        catch (error) {
            throw new RepositoryException("Failed to find package by slug", 500, error);
        }
    }
    async findCoursesByPackageId(packageId) {
        try {
            const [rows] = await pool.execute(`SELECT
           c.id AS course_id,
           c.title,
           c.slug,
           c.description,
           c.thumbnail_url,
           c.price,
           c.status,
           pc.position,
           pc.added_at
         FROM package_courses pc
         INNER JOIN courses c ON c.id = pc.course_id
         WHERE pc.package_id = ?
         ORDER BY pc.position ASC, pc.added_at ASC`, [packageId]);
            return rows;
        }
        catch (error) {
            throw new RepositoryException("Failed to find courses for package", 500, error);
        }
    }
    async create(item) {
        try {
            await pool.execute(`INSERT INTO packages
          (id, created_by, discount_id, title, slug, description, thumbnail_url, price, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                item.id,
                item.created_by ?? null,
                item.discount_id ?? null,
                item.title,
                item.slug,
                item.description,
                item.thumbnail_url ?? null,
                item.price ?? 0,
                item.status ?? "DRAFT",
            ]);
            return (await this.findById(item.id)) ?? item;
        }
        catch (error) {
            throw new RepositoryException("Failed to create package", 500, error);
        }
    }
    async update(id, item) {
        const allowedFields = [
            "discount_id",
            "title",
            "slug",
            "description",
            "thumbnail_url",
            "price",
            "status",
        ];
        const fields = allowedFields.filter((field) => item[field] !== undefined);
        if (fields.length === 0) {
            return this.findById(id);
        }
        try {
            const values = fields.map((field) => item[field]);
            await pool.execute(`UPDATE packages
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`, [...values, id]);
            return this.findById(id);
        }
        catch (error) {
            throw new RepositoryException("Failed to update package", 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM packages WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException("Failed to delete package", 500, error);
        }
    }
}
export default PackageRepository;
//# sourceMappingURL=PackageRepository.js.map