import type ICourseInstructor from "./interfaces/ICourseInstructor.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface CourseInstructorRow extends RowDataPacket, ICourseInstructor {}

class CourseInstructorRepository {
  async findAll(): Promise<ICourseInstructor[]> {
    try {
      const [rows] = await pool.execute<CourseInstructorRow[]>(
        `SELECT ci.course_id, ci.instructor_id, ci.assigned_at, c.title as course_title, u.full_name as instructor_name 
         FROM course_instructors ci
         JOIN courses c ON ci.course_id = c.id
         JOIN instructors i ON ci.instructor_id = i.id
         JOIN users u ON i.user_id = u.id`,
      );
      return rows;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find all course instructor assignments",
        500,
        error,
      );
    }
  }

  async findByCourseAndInstructor(
    course_id: string,
    instructor_id: string,
  ): Promise<ICourseInstructor | null> {
    try {
      const [rows] = await pool.execute<CourseInstructorRow[]>(
        "SELECT course_id, instructor_id, assigned_at FROM course_instructors WHERE course_id = ? AND instructor_id = ? LIMIT 1",
        [course_id, instructor_id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to check existing course instructor assignment",
        500,
        error,
      );
    }
  }

  async create(item: ICourseInstructor): Promise<ICourseInstructor> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO course_instructors (course_id, instructor_id, assigned_at)
         VALUES (?, ?, NOW())`,
        [item.course_id, item.instructor_id],
      );
      return item;
    } catch (error) {
      throw new RepositoryException(
        "Failed to assign instructor to course",
        500,
        error,
      );
    }
  }

  async delete(course_id: string, instructor_id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM course_instructors WHERE course_id = ? AND instructor_id = ?",
        [course_id, instructor_id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to remove instructor from course",
        500,
        error,
      );
    }
  }
}

export default CourseInstructorRepository;
