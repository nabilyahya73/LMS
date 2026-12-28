import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
class FeedbackRepository {
    constructor() { }
    async findAll() {
        try {
            const [rows] = await pool.execute(`SELECT f.*, u.full_name as student_name, c.title as course_title 
         FROM feedback f
         JOIN users u ON f.student_id = u.id
         JOIN courses c ON f.course_id = c.id
         ORDER BY f.created_at DESC`);
            return rows;
        }
        catch (error) {
            try {
                const [rows] = await pool.execute("SELECT * FROM feedback ORDER BY created_at DESC");
                return rows;
            }
            catch (fallbackError) {
                throw new RepositoryException("Failed to find all feedback records", 500, error);
            }
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.execute("SELECT * FROM feedback WHERE id = ? LIMIT 1", [id]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find feedback by ID", 500, error);
        }
    }
    async findByStudentAndCourse(studentId, courseId) {
        try {
            const [rows] = await pool.execute("SELECT * FROM feedback WHERE student_id = ? AND course_id = ? LIMIT 1", [studentId, courseId]);
            return rows[0] ?? null;
        }
        catch (error) {
            throw new RepositoryException("Failed to find feedback by student and course", 500, error);
        }
    }
    async create(item) {
        try {
            await pool.execute(`INSERT INTO feedback (id, student_id, course_id, rating, comment)
         VALUES (?, ?, ?, ?, ?)`, [
                item.id,
                item.student_id,
                item.course_id,
                item.rating,
                item.comment ?? null,
            ]);
            return item;
        }
        catch (error) {
            if (error.code === "ER_DUP_ENTRY") {
                throw new RepositoryException("You have already submitted feedback for this course.", 400, error);
            }
            throw new RepositoryException("Failed to create feedback", 500, error);
        }
    }
    async update(id, item) {
        const allowedFields = ["rating", "comment"];
        const fields = allowedFields.filter((field) => item[field] !== undefined);
        if (fields.length === 0) {
            return this.findById(id);
        }
        try {
            const values = fields.map((field) => item[field]);
            await pool.execute(`UPDATE feedback
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`, [...values, id]);
            return this.findById(id);
        }
        catch (error) {
            throw new RepositoryException("Failed to update feedback", 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM feedback WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException("Failed to delete feedback", 500, error);
        }
    }
}
export default FeedbackRepository;
//# sourceMappingURL=FeedbackRepository.js.map