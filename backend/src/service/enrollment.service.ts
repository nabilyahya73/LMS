import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import type {
  IEnrollment,
  ICreateEnrollmentDto,
} from "../repository/interfaces/IEnrollment.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
import { pool } from "../config/db.js";

interface PackageCourseRow extends RowDataPacket {
  course_id: string;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "Unknown error";
}

export class EnrollmentService {
  async getAllEnrollments(): Promise<IEnrollment[]> {
    try {
      return await RepositoryFactory.create("enrollment").findAll();
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[EnrollmentService.getAllEnrollments] Unexpected error: ${getErrorMessage(error)}`,
        500,
      );
    }
  }

  async getEnrollmentsByStudentId(studentId: string): Promise<RowDataPacket[]> {
    try {
      return await RepositoryFactory.create("enrollment").findByStudentId(
        studentId,
      );
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[EnrollmentService.getEnrollmentsByStudentId] Unexpected error: ${getErrorMessage(error)}`,
        500,
      );
    }
  }

  async getEnrollmentById(id: string): Promise<IEnrollment> {
    try {
      const enrollment =
        await RepositoryFactory.create("enrollment").findById(id);
      if (!enrollment) {
        throw new ServiceException(
          `[EnrollmentService.getEnrollmentById] Enrollment with ID '${id}' not found.`,
          404,
        );
      }
      return enrollment;
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[EnrollmentService.getEnrollmentById] Unexpected error for ID ${id}: ${getErrorMessage(error)}`,
        500,
      );
    }
  }

  async createEnrollment(data: ICreateEnrollmentDto): Promise<IEnrollment> {
    const courseId = data.course_id?.trim() || null;
    const packageId = data.package_id?.trim() || null;

    if (
      !data.full_name?.trim() ||
      !data.email?.trim() ||
      (!courseId && !packageId)
    ) {
      throw new ServiceException(
        `[EnrollmentService.createEnrollment] Validation failed: full_name, email, and either course_id or package_id are required.`,
        400,
      );
    }

    if (courseId && packageId) {
      throw new ServiceException(
        `[EnrollmentService.createEnrollment] Validation failed: provide either course_id or package_id, not both.`,
        400,
      );
    }

    const email = data.email.trim().toLowerCase();
    const fullName = data.full_name.trim();
    const enrollmentRepo = RepositoryFactory.create("enrollment");
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const targetCourseIds: string[] = [];

      if (courseId) {
        const course =
          await RepositoryFactory.create("course").findById(courseId);
        if (!course) {
          throw new ServiceException(
            `[EnrollmentService.createEnrollment] Course '${courseId}' not found.`,
            404,
          );
        }
        targetCourseIds.push(courseId);
      } else if (packageId) {
        const pkg =
          await RepositoryFactory.create("package").findById(packageId);
        if (!pkg) {
          throw new ServiceException(
            `[EnrollmentService.createEnrollment] Package '${packageId}' not found.`,
            404,
          );
        }

        const [pkgCourses] = await connection.query<PackageCourseRow[]>(
          `SELECT course_id FROM package_courses WHERE package_id = ? ORDER BY position ASC, added_at ASC`,
          [packageId],
        );
        for (const row of pkgCourses) {
          if (row.course_id) targetCourseIds.push(String(row.course_id));
        }
      }

      if (targetCourseIds.length === 0) {
        throw new ServiceException(
          `[EnrollmentService.createEnrollment] No courses found for enrollment.`,
          400,
        );
      }

      const existingUser =
        await RepositoryFactory.create("user").findByEmail(email);
      let studentId: string;

      if (existingUser) {
        studentId = existingUser.id;
      } else {
        studentId = randomUUID();
        const dummyPasswordHash =
          "$2b$12$placeholderHashForExistingStudentAccount";
        await connection.query(
          `INSERT INTO users (id, full_name, email, password_hash, role, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'STUDENT', 1, NOW(), NOW())`,
          [studentId, fullName, email, dummyPasswordHash],
        );
      }

      const createdIds: string[] = [];

      for (const cId of targetCourseIds) {
        const existingEnrollment = await enrollmentRepo.findByStudentAndCourse(
          studentId,
          cId,
        );
        if (existingEnrollment) {
          if (targetCourseIds.length === 1) {
            throw new ServiceException(
              `[EnrollmentService.createEnrollment] Student is already enrolled in this course.`,
              409,
            );
          }
          createdIds.push(existingEnrollment.id);
          continue;
        }

        const enrollmentId = randomUUID();
        await connection.query(
          `INSERT INTO enrollments (id, student_id, course_id, package_id, status, enrolled_at)
           VALUES (?, ?, ?, ?, 'ACTIVE', NOW())`,
          [enrollmentId, studentId, cId, packageId],
        );
        createdIds.push(enrollmentId);
      }

      await connection.commit();
      return await this.getEnrollmentById(createdIds[0]!);
    } catch (error: unknown) {
      await connection.rollback();
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[EnrollmentService.createEnrollment] Transaction failed: ${getErrorMessage(error)}`,
        500,
      );
    } finally {
      connection.release();
    }
  }

  async deleteEnrollment(id: string): Promise<boolean> {
    return await RepositoryFactory.create("enrollment").delete(id);
  }
}

export default EnrollmentService;
