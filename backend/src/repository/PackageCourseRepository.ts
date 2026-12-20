import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../config/db.js";
import type IRepository from "./interfaces/IRepository.js";
import type IPackageCourse from "./interfaces/IPackageCourse.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface PackageCourseRow extends RowDataPacket {
  package_id: string;
  course_id: string;
  position: number;
  added_at: Date;
}

class PackageCourseRepository implements IRepository<IPackageCourse> {
  private toEntity(row: PackageCourseRow): IPackageCourse {
    return {
      id: `${row.package_id}:${row.course_id}`,
      package_id: row.package_id,
      course_id: row.course_id,
      position: Number(row.position ?? 1),
      added_at: row.added_at,
    };
  }

  async findAll(): Promise<IPackageCourse[]> {
    try {
      const [rows] = await pool.execute<PackageCourseRow[]>(
        "SELECT * FROM package_courses ORDER BY package_id ASC, position ASC",
      );
      return rows.map((row) => this.toEntity(row));
    } catch (error) {
      throw new RepositoryException(
        "Failed to find all package courses",
        500,
        error,
      );
    }
  }

  // Expects composite ID format "packageId:courseId"
  async findById(id: string): Promise<IPackageCourse | null> {
    if (!id) return null;
    const [packageId, courseId] = id.split(":");
    if (!packageId || !courseId) return null;
    return this.findByPackageAndCourse(packageId, courseId);
  }

  async findByPackageAndCourse(
    packageId: string,
    courseId: string,
  ): Promise<IPackageCourse | null> {
    try {
      const [rows] = await pool.execute<PackageCourseRow[]>(
        "SELECT * FROM package_courses WHERE package_id = ? AND course_id = ? LIMIT 1",
        [packageId ?? null, courseId ?? null],
      );
      return rows[0] ? this.toEntity(rows[0]) : null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find package course record",
        500,
        error,
      );
    }
  }

  async findByPackageId(packageId: string): Promise<IPackageCourse[]> {
    try {
      const [rows] = await pool.execute<PackageCourseRow[]>(
        "SELECT * FROM package_courses WHERE package_id = ? ORDER BY position ASC, added_at ASC",
        [packageId ?? null],
      );
      return rows.map((row) => this.toEntity(row));
    } catch (error) {
      throw new RepositoryException(
        "Failed to find courses in package",
        500,
        error,
      );
    }
  }

  async create(item: IPackageCourse): Promise<IPackageCourse> {
    try {
      const position = Number.isFinite(Number(item.position))
        ? Number(item.position)
        : 1;

      await pool.execute<ResultSetHeader>(
        `INSERT INTO package_courses (package_id, course_id, position)
         VALUES (?, ?, ?)`,
        [item.package_id ?? null, item.course_id ?? null, position],
      );

      const created = await this.findByPackageAndCourse(
        item.package_id,
        item.course_id,
      );
      return created ?? item;
    } catch (error) {
      throw new RepositoryException(
        "Failed to add course to package",
        500,
        error,
      );
    }
  }

  async update(
    id: string,
    item: Partial<IPackageCourse>,
  ): Promise<IPackageCourse | null> {
    if (!id) return null;
    const [packageId, courseId] = id.split(":");
    if (!packageId || !courseId) return null;

    if (item.position === undefined) {
      return this.findByPackageAndCourse(packageId, courseId);
    }

    try {
      const position = Number(item.position);
      await pool.execute<ResultSetHeader>(
        "UPDATE package_courses SET position = ? WHERE package_id = ? AND course_id = ?",
        [position, packageId, courseId],
      );
      return this.findByPackageAndCourse(packageId, courseId);
    } catch (error) {
      throw new RepositoryException(
        "Failed to update package course position",
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    if (!id) return false;
    const [packageId, courseId] = id.split(":");
    if (!packageId || !courseId) return false;
    return this.removeCourseFromPackage(packageId, courseId);
  }

  async removeCourseFromPackage(
    packageId: string,
    courseId: string,
  ): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM package_courses WHERE package_id = ? AND course_id = ?",
        [packageId ?? null, courseId ?? null],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to remove course from package",
        500,
        error,
      );
    }
  }

  async replacePackageCourses(
    packageId: string,
    courseIds: string[],
  ): Promise<void> {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.execute<ResultSetHeader>(
        "DELETE FROM package_courses WHERE package_id = ?",
        [packageId ?? null],
      );

      const uniqueCourseIds = Array.from(
        new Set((courseIds ?? []).filter((cid): cid is string => Boolean(cid))),
      );

      for (let i = 0; i < uniqueCourseIds.length; i++) {
        await conn.execute<ResultSetHeader>(
          `INSERT INTO package_courses (package_id, course_id, position)
           VALUES (?, ?, ?)`,
          [packageId ?? null, uniqueCourseIds[i] ?? null, i + 1],
        );
      }

      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw new RepositoryException(
        "Failed to sync courses for package",
        500,
        error,
      );
    } finally {
      conn.release();
    }
  }
}

export default PackageCourseRepository;
