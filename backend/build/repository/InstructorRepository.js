import { pool } from "../config/db.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
export class InstructorRepository {
    async findAll() {
        try {
            const [rows] = await pool.query(`SELECT u.id as user_id, i.id as id, u.full_name, u.email, u.role, u.is_active, 
                i.bio, i.profile_image, u.created_at, u.updated_at 
         FROM users u 
         JOIN instructors i ON u.id = i.user_id 
         WHERE u.role = 'TEACHER' 
         ORDER BY u.created_at DESC`);
            return rows;
        }
        catch (error) {
            throw new RepositoryException(`[InstructorRepository.findAll] Database query failed: ${error.message}`, 500, error);
        }
    }
    async findById(id) {
        try {
            const [rows] = await pool.query(`SELECT u.id as user_id, i.id as id, u.full_name, u.email, u.role, u.is_active, 
                i.bio, i.profile_image, u.created_at, u.updated_at 
         FROM users u 
         JOIN instructors i ON u.id = i.user_id 
         WHERE i.id = ? AND u.role = 'TEACHER'`, [id]);
            return rows.length > 0 ? rows[0] : null;
        }
        catch (error) {
            throw new RepositoryException(`[InstructorRepository.findById] Database query failed for ID ${id}: ${error.message}`, 500, error);
        }
    }
    async create(item) {
        throw new RepositoryException("[InstructorRepository.create] Dual-table creation must be executed via transaction in InstructorService.", 500);
    }
    async update(id, item) {
        throw new RepositoryException("[InstructorRepository.update] Dual-table updates must be executed via transaction in InstructorService.", 500);
    }
    async delete(id) {
        try {
            const instructor = await this.findById(id);
            if (!instructor) {
                throw new RepositoryException(`[InstructorRepository.delete] Instructor with ID ${id} not found.`, 404);
            }
            // Deleting from users table cascades deletion to the instructors table via foreign key constraint
            const [result] = await pool.query("DELETE FROM users WHERE id = ?", [
                instructor.user_id,
            ]);
            return result.affectedRows > 0;
        }
        catch (error) {
            if (error instanceof RepositoryException)
                throw error;
            throw new RepositoryException(`[InstructorRepository.delete] Failed to delete instructor ID ${id}: ${error.message}`, 500, error);
        }
    }
}
export default InstructorRepository;
//# sourceMappingURL=InstructorRepository.js.map