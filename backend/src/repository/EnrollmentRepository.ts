import { pool } from "../config/db.js";
import type { IEnrollment, IEnrollDetails } from "./interfaces/IEnrollment.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
import IRepository from "./interfaces/IRepository.js";

export class EnrollmentRepository implements IRepository<IEnrollment> {
  async findAll(): Promise<IEnrollDetails[]> {
    try {
      const [rows] = await pool.query(
        `SELECT e.id, e.student_id, e.course_id, e.package_id, e.status, e.enrolled_at, e.completed_at,
                u.full_name as student_name, u.email as student_email,
                c.title as course_title, p.title as package_title
         FROM enrollments e
         JOIN users u ON e.student_id = u.id
         JOIN courses c ON e.course_id = c.id
         LEFT JOIN packages p ON e.package_id = p.id
         ORDER BY e.enrolled_at DESC`,
      );
      return rows as IEnrollDetails[];
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.findAll] Database query failed: ${error.message}`,
        500,
        error,
      );
    }
  }

  async findById(id: string): Promise<IEnrollDetails | null> {
    try {
      const [rows]: any = await pool.query(
        `SELECT e.id, e.student_id, e.course_id, e.package_id, e.status, e.enrolled_at, e.completed_at,
                u.full_name as student_name, u.email as student_email,
                c.title as course_title, p.title as package_title
         FROM enrollments e
         JOIN users u ON e.student_id = u.id
         JOIN courses c ON e.course_id = c.id
         LEFT JOIN packages p ON e.package_id = p.id
         WHERE e.id = ?`,
        [id],
      );
      return rows.length > 0 ? (rows[0] as IEnrollDetails) : null;
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.findById] Database query failed for ID ${id}: ${error.message}`,
        500,
        error,
      );
    }
  }

  async findByStudentId(studentId: string): Promise<any[]> {
    try {
      const [rows]: any = await pool.query(
        `SELECT 
            e.id AS enrollment_id,
            e.package_id,
            p.title AS package_title,
            e.status AS enrollment_status,
            e.enrolled_at,
            c.id AS id,
            c.title,
            c.description,
            c.thumbnail_url,
            (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons,
            (
              SELECT COUNT(lp.id) 
              FROM lesson_progress lp 
              JOIN lessons l2 ON lp.lesson_id = l2.id 
              WHERE lp.enrollment_id = e.id AND lp.is_completed = 1 AND l2.course_id = c.id
            ) AS completed_lessons
         FROM enrollments e
         JOIN courses c ON e.course_id = c.id
         LEFT JOIN packages p ON e.package_id = p.id
         WHERE e.student_id = ?
         ORDER BY e.enrolled_at DESC`,
        [studentId],
      );
      return rows;
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.findByStudentId] Query failed for student ${studentId}: ${error.message}`,
        500,
        error,
      );
    }
  }

  async findByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Promise<IEnrollment | null> {
    try {
      const [rows]: any = await pool.query(
        `SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?`,
        [studentId, courseId],
      );
      return rows.length > 0 ? (rows[0] as IEnrollment) : null;
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.findByStudentAndCourse] Query failed: ${error.message}`,
        500,
        error,
      );
    }
  }

  async create(item: any): Promise<IEnrollment> {
    throw new RepositoryException(
      "[EnrollmentRepository.create] Direct creation must be executed via transaction in EnrollmentService.",
      500,
    );
  }

  async update(id: string, item: any): Promise<IEnrollment | null> {
    try {
      const [result]: any = await pool.query(
        `UPDATE enrollments SET status = ? WHERE id = ?`,
        [item.status, id],
      );
      if (result.affectedRows === 0) return null;
      return await this.findById(id);
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.update] Failed to update enrollment ID ${id}: ${error.message}`,
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result]: any = await pool.query(
        "DELETE FROM enrollments WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error: any) {
      throw new RepositoryException(
        `[EnrollmentRepository.delete] Failed to delete enrollment ID ${id}: ${error.message}`,
        500,
        error,
      );
    }
  }
}

export default EnrollmentRepository;
