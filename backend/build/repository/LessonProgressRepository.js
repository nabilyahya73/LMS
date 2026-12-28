import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
export class LessonProgressRepository {
    async findAll() {
        try {
            const [rows] = await pool.query(`SELECT 
            lp.*,
            l.title AS lesson_title,
            l.position AS lesson_position,
            l.duration_seconds,
            e.course_id,
            e.student_id,
            u.full_name AS student_name,
            u.email AS student_email,
            c.title AS course_title
         FROM lesson_progress lp
         JOIN lessons l ON lp.lesson_id = l.id
         JOIN enrollments e ON lp.enrollment_id = e.id
         JOIN users u ON e.student_id = u.id
         JOIN courses c ON e.course_id = c.id
         ORDER BY lp.updated_at DESC`);
            return rows;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.findAll] Database query failed: ${error.message}`, 500, error);
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.query(`SELECT lp.*, l.title AS lesson_title, l.position AS lesson_position,
                l.duration_seconds, e.course_id, e.student_id
         FROM lesson_progress lp
         JOIN lessons l ON lp.lesson_id = l.id
         JOIN enrollments e ON lp.enrollment_id = e.id
         WHERE lp.id = ?`, [id]);
            return rows.length > 0 ? rows[0] : null;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.findById] Database query failed for ID ${id}: ${error.message}`, 500, error);
        }
    }
    async findByEnrollmentAndLesson(enrollmentId, lessonId) {
        try {
            const [rows] = await pool.query(`SELECT * FROM lesson_progress WHERE enrollment_id = ? AND lesson_id = ?`, [enrollmentId, lessonId]);
            return rows.length > 0 ? rows[0] : null;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.findByEnrollmentAndLesson] Query failed: ${error.message}`, 500, error);
        }
    }
    async findByEnrollmentId(enrollmentId) {
        try {
            const [rows] = await pool.query(`SELECT lp.*, l.title AS lesson_title, l.position AS lesson_position,
                l.duration_seconds, e.course_id, e.student_id
         FROM lesson_progress lp
         JOIN lessons l ON lp.lesson_id = l.id
         JOIN enrollments e ON lp.enrollment_id = e.id
         WHERE lp.enrollment_id = ?
         ORDER BY l.position ASC`, [enrollmentId]);
            return rows;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.findByEnrollmentId] Query failed: ${error.message}`, 500, error);
        }
    }
    async findByStudentAndCourse(studentId, courseId) {
        try {
            const [rows] = await pool.query(`SELECT lp.*, l.title AS lesson_title, l.position AS lesson_position,
                l.duration_seconds, e.course_id, e.student_id
         FROM lesson_progress lp
         JOIN lessons l ON lp.lesson_id = l.id
         JOIN enrollments e ON lp.enrollment_id = e.id
         WHERE e.student_id = ? AND e.course_id = ?
         ORDER BY l.position ASC`, [studentId, courseId]);
            return rows;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.findByStudentAndCourse] Query failed: ${error.message}`, 500, error);
        }
    }
    async create(item) {
        try {
            const id = item.id || randomUUID();
            const isCompleted = item.is_completed ? 1 : 0;
            const lastPosition = item.last_position_seconds ?? 0;
            await pool.query(`INSERT INTO lesson_progress 
           (id, enrollment_id, lesson_id, is_completed, last_position_seconds, completed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ${isCompleted ? "NOW()" : "NULL"}, NOW())`, [id, item.enrollment_id, item.lesson_id, isCompleted, lastPosition]);
            const created = await this.findById(id);
            if (!created) {
                throw new RepositoryException("[LessonProgressRepository.create] Failed to retrieve created record.", 500);
            }
            return created;
        }
        catch (error) {
            if (error instanceof RepositoryException)
                throw error;
            throw new RepositoryException(`[LessonProgressRepository.create] Failed to create progress: ${error.message}`, 500, error);
        }
    }
    async upsert(item) {
        try {
            const id = randomUUID();
            const isCompleted = item.is_completed ? 1 : 0;
            const lastPosition = item.last_position_seconds ?? 0;
            await pool.query(`INSERT INTO lesson_progress 
           (id, enrollment_id, lesson_id, is_completed, last_position_seconds, completed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ${isCompleted ? "NOW()" : "NULL"}, NOW())
         ON DUPLICATE KEY UPDATE
           is_completed = GREATEST(is_completed, VALUES(is_completed)),
           last_position_seconds = VALUES(last_position_seconds),
           completed_at = CASE
             WHEN is_completed = 0 AND VALUES(is_completed) = 1 THEN NOW()
             ELSE completed_at
           END,
           updated_at = NOW()`, [id, item.enrollment_id, item.lesson_id, isCompleted, lastPosition]);
            const record = await this.findByEnrollmentAndLesson(item.enrollment_id, item.lesson_id);
            if (!record) {
                throw new RepositoryException("[LessonProgressRepository.upsert] Failed to retrieve upserted record.", 500);
            }
            return record;
        }
        catch (error) {
            if (error instanceof RepositoryException)
                throw error;
            throw new RepositoryException(`[LessonProgressRepository.upsert] Upsert failed: ${error.message}`, 500, error);
        }
    }
    async update(id, item) {
        try {
            const fields = [];
            const values = [];
            if (item.is_completed !== undefined) {
                fields.push("is_completed = ?");
                values.push(item.is_completed ? 1 : 0);
                fields.push(item.is_completed ? "completed_at = NOW()" : "completed_at = NULL");
            }
            if (item.last_position_seconds !== undefined) {
                fields.push("last_position_seconds = ?");
                values.push(item.last_position_seconds);
            }
            if (fields.length === 0)
                return await this.findById(id);
            values.push(id);
            const [result] = await pool.query(`UPDATE lesson_progress SET ${fields.join(", ")}, updated_at = NOW() WHERE id = ?`, values);
            if (result.affectedRows === 0)
                return null;
            return await this.findById(id);
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.update] Failed to update ID ${id}: ${error.message}`, 500, error);
        }
    }
    async delete(id) {
        try {
            const [result] = await pool.query("DELETE FROM lesson_progress WHERE id = ?", [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            throw new RepositoryException(`[LessonProgressRepository.delete] Failed to delete ID ${id}: ${error.message}`, 500, error);
        }
    }
}
export default LessonProgressRepository;
//# sourceMappingURL=LessonProgressRepository.js.map