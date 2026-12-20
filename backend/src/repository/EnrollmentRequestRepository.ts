import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import { randomUUID } from "node:crypto";

import { pool } from "../config/db.js";
import type IRepository from "./interfaces/IRepository.js";
import type {
  EnrollmentRequestStatus,
  IEnrollmentRequest,
  IEnrollmentRequestWithDetails,
} from "./interfaces/IEnrollmentRequest.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface EnrollmentRequestRow
  extends RowDataPacket, IEnrollmentRequestWithDetails {}

interface UserIdRow extends RowDataPacket {
  id: string;
}

interface EnrollmentIdRow extends RowDataPacket {
  id: string;
}

interface PackageCourseIdRow extends RowDataPacket {
  course_id: string;
}

class EnrollmentRequestRepository implements IRepository<IEnrollmentRequest> {
  private readonly selectWithDetails = `
    SELECT
      er.id,
      er.full_name,
      er.email,
      er.password_hash,
      er.course_id,
      er.package_id,
      er.status,
      er.rejection_reason,
      er.reviewed_by,
      er.created_at,
      er.reviewed_at,
      c.title AS course_title,
      p.title AS package_title,
      u.full_name AS reviewer_name
    FROM enrollment_requests er
    LEFT JOIN courses c ON er.course_id = c.id
    LEFT JOIN packages p ON er.package_id = p.id
    LEFT JOIN users u ON er.reviewed_by = u.id
  `;

  async findAll(): Promise<IEnrollmentRequestWithDetails[]> {
    try {
      const [rows] = await pool.execute<EnrollmentRequestRow[]>(
        `${this.selectWithDetails}
         ORDER BY er.created_at DESC`,
      );

      return rows;
    } catch (error) {
      throw new RepositoryException(
        "Failed to retrieve enrollment requests",
        500,
        error,
      );
    }
  }

  async findById(id: string): Promise<IEnrollmentRequestWithDetails | null> {
    try {
      const [rows] = await pool.execute<EnrollmentRequestRow[]>(
        `${this.selectWithDetails}
         WHERE er.id = ?
         LIMIT 1`,
        [id],
      );

      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find enrollment request by ID",
        500,
        error,
      );
    }
  }

  async findByEmailAndCourse(
    email: string,
    courseId: string,
  ): Promise<IEnrollmentRequest | null> {
    try {
      const [rows] = await pool.execute<EnrollmentRequestRow[]>(
        `SELECT *
         FROM enrollment_requests
         WHERE email = ? AND course_id = ?
         LIMIT 1`,
        [email, courseId],
      );

      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to check existing course enrollment request",
        500,
        error,
      );
    }
  }

  async findByEmailAndPackage(
    email: string,
    packageId: string,
  ): Promise<IEnrollmentRequest | null> {
    try {
      const [rows] = await pool.execute<EnrollmentRequestRow[]>(
        `SELECT *
         FROM enrollment_requests
         WHERE email = ? AND package_id = ?
         LIMIT 1`,
        [email, packageId],
      );

      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to check existing package enrollment request",
        500,
        error,
      );
    }
  }

  async create(item: IEnrollmentRequest): Promise<IEnrollmentRequest> {
    try {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO enrollment_requests (
          id,
          full_name,
          email,
          password_hash,
          course_id,
          package_id,
          status,
          rejection_reason,
          reviewed_by,
          reviewed_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.full_name,
          item.email,
          item.password_hash,
          item.course_id ?? null,
          item.package_id ?? null,
          item.status ?? "PENDING",
          item.rejection_reason ?? null,
          item.reviewed_by ?? null,
          item.reviewed_at ?? null,
        ],
      );

      return item;
    } catch (error) {
      throw new RepositoryException(
        "Failed to create enrollment request",
        500,
        error,
      );
    }
  }

  async update(
    id: string,
    item: Partial<IEnrollmentRequest>,
  ): Promise<IEnrollmentRequest | null> {
    const allowedFields = [
      "full_name",
      "email",
      "password_hash",
      "course_id",
      "package_id",
      "status",
      "rejection_reason",
      "reviewed_by",
      "reviewed_at",
    ] as const;

    const fields = allowedFields.filter((field) => item[field] !== undefined);

    if (fields.length === 0) {
      const existing = await this.findById(id);

      if (!existing) return null;

      const {
        course_title: _courseTitle,
        package_title: _packageTitle,
        reviewer_name: _reviewerName,
        ...request
      } = existing;

      return request as IEnrollmentRequest;
    }

    try {
      const values = fields.map((field) => item[field] ?? null);

      await pool.execute<ResultSetHeader>(
        `UPDATE enrollment_requests
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE id = ?`,
        [...values, id],
      );

      const updated = await this.findById(id);

      if (!updated) return null;

      const {
        course_title: _courseTitle,
        package_title: _packageTitle,
        reviewer_name: _reviewerName,
        ...request
      } = updated;

      return request as IEnrollmentRequest;
    } catch (error) {
      throw new RepositoryException(
        "Failed to update enrollment request",
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        `DELETE FROM enrollment_requests
         WHERE id = ?`,
        [id],
      );

      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to delete enrollment request",
        500,
        error,
      );
    }
  }

  private async upsertCourseEnrollment(
    conn: PoolConnection,
    studentId: string,
    courseId: string,
    packageId: string | null,
  ): Promise<string> {
    const [enrollRows] = await conn.execute<EnrollmentIdRow[]>(
      `SELECT id
       FROM enrollments
       WHERE student_id = ? AND course_id = ?
       LIMIT 1
       FOR UPDATE`,
      [studentId, courseId],
    );

    if (enrollRows.length > 0) {
      const enrollmentId = String(enrollRows[0]?.id);
      await conn.execute<ResultSetHeader>(
        `UPDATE enrollments
         SET status = 'ACTIVE',
             package_id = COALESCE(?, package_id)
         WHERE id = ?`,
        [packageId, enrollmentId],
      );
      return enrollmentId;
    }

    const enrollmentId = randomUUID();
    await conn.execute<ResultSetHeader>(
      `INSERT INTO enrollments (
        id,
        student_id,
        course_id,
        package_id,
        status
      )
      VALUES (?, ?, ?, ?, 'ACTIVE')`,
      [enrollmentId, studentId, courseId, packageId],
    );

    return enrollmentId;
  }

  async approveRequest(
    requestId: string,
    adminId: string,
  ): Promise<{
    request: IEnrollmentRequestWithDetails;
    userId: string;
    enrollmentId: string;
    enrollmentIds: string[];
  }> {
    let conn: PoolConnection | undefined;
    let transactionStarted = false;

    try {
      conn = await pool.getConnection();

      await conn.beginTransaction();
      transactionStarted = true;

      const [reqRows] = await conn.execute<EnrollmentRequestRow[]>(
        `SELECT *
         FROM enrollment_requests
         WHERE id = ?
         FOR UPDATE`,
        [requestId],
      );

      const request = reqRows[0];

      if (!request) {
        throw new RepositoryException("Enrollment request not found", 404);
      }

      if (request.status !== "PENDING") {
        throw new RepositoryException(
          `Cannot approve a request with status '${request.status}'`,
          409,
        );
      }

      const [userRows] = await conn.execute<UserIdRow[]>(
        `SELECT id
         FROM users
         WHERE email = ?
         LIMIT 1
         FOR UPDATE`,
        [request.email],
      );

      let userId: string;

      if (userRows.length > 0) {
        userId = String(userRows[0]?.id);
      } else {
        userId = randomUUID();

        await conn.execute<ResultSetHeader>(
          `INSERT INTO users (
            id,
            full_name,
            email,
            password_hash,
            role,
            is_active
          )
          VALUES (?, ?, ?, ?, 'STUDENT', 1)`,
          [userId, request.full_name, request.email, request.password_hash],
        );
      }

      const targetCourseIds: string[] = [];

      if (request.course_id) {
        targetCourseIds.push(request.course_id);
      } else if (request.package_id) {
        const [pkgCourseRows] = await conn.execute<PackageCourseIdRow[]>(
          `SELECT course_id
           FROM package_courses
           WHERE package_id = ?
           ORDER BY position ASC, added_at ASC`,
          [request.package_id],
        );

        for (const row of pkgCourseRows) {
          if (row.course_id) {
            targetCourseIds.push(String(row.course_id));
          }
        }
      }

      if (targetCourseIds.length === 0) {
        throw new RepositoryException(
          "No courses found for this enrollment request",
          400,
        );
      }

      const enrollmentIds: string[] = [];
      for (const courseId of targetCourseIds) {
        const eid = await this.upsertCourseEnrollment(
          conn,
          userId,
          courseId,
          request.package_id ?? null,
        );
        enrollmentIds.push(eid);
      }

      const reviewedAt = new Date();

      await conn.execute<ResultSetHeader>(
        `UPDATE enrollment_requests
         SET
           status = ?,
           reviewed_by = ?,
           reviewed_at = ?,
           rejection_reason = NULL
         WHERE id = ?`,
        [
          "APPROVED" satisfies EnrollmentRequestStatus,
          adminId,
          reviewedAt,
          requestId,
        ],
      );

      await conn.commit();
      transactionStarted = false;

      const updatedRequest = await this.findById(requestId);

      if (!updatedRequest) {
        throw new RepositoryException(
          "Failed to load approved enrollment request",
          500,
        );
      }

      return {
        request: updatedRequest,
        userId,
        enrollmentId: enrollmentIds[0]!,
        enrollmentIds,
      };
    } catch (error) {
      if (conn && transactionStarted) {
        try {
          await conn.rollback();
        } catch {
          // Preserve the original error.
        }
      }

      if (error instanceof RepositoryException) {
        throw error;
      }

      throw new RepositoryException(
        "Failed to approve enrollment request",
        500,
        error,
      );
    } finally {
      conn?.release();
    }
  }
}

export default EnrollmentRequestRepository;
