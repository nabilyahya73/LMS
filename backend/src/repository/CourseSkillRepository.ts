import type { ICourseSkill } from "./interfaces/ICourseSkill.js";
import type IRepository from "./interfaces/IRepository.js";
import { pool } from "../config/db.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import RepositoryException from "../utils/exceptions/repositoryException.js";

interface CourseSkillRow extends RowDataPacket, ICourseSkill {}

class CourseSkillRepository implements IRepository<ICourseSkill> {
  constructor() {}

  async findAll(): Promise<ICourseSkill[]> {
    try {
      const [rows] = await pool.execute<CourseSkillRow[]>(`
        SELECT
          cs.course_id,
          cs.skill_id,
          cs.position,
          cs.created_at,
          s.name AS skill_name,
          c.title AS course_title
        FROM course_skills cs
        INNER JOIN skills s ON s.id = cs.skill_id
        INNER JOIN courses c ON c.id = cs.course_id
        ORDER BY cs.course_id ASC, cs.position ASC
      `);
      return rows;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find all course skills",
        500,
        error,
      );
    }
  }

  async findById(id: string): Promise<ICourseSkill | null> {
    try {
      const [rows] = await pool.execute<CourseSkillRow[]>(
        `SELECT
          cs.course_id,
          cs.skill_id,
          cs.position,
          cs.created_at,
          s.name AS skill_name,
          c.title AS course_title
         FROM course_skills cs
         INNER JOIN skills s ON s.id = cs.skill_id
         INNER JOIN courses c ON c.id = cs.course_id
         WHERE cs.course_id = ?
         ORDER BY cs.position ASC
         LIMIT 1`,
        [id],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find course skill by ID",
        500,
        error,
      );
    }
  }

  async findByCourseAndSkill(
    courseId: string,
    skillId: string,
  ): Promise<ICourseSkill | null> {
    try {
      const [rows] = await pool.execute<CourseSkillRow[]>(
        `SELECT
          cs.course_id,
          cs.skill_id,
          cs.position,
          cs.created_at,
          s.name AS skill_name,
          c.title AS course_title
         FROM course_skills cs
         INNER JOIN skills s ON s.id = cs.skill_id
         INNER JOIN courses c ON c.id = cs.course_id
         WHERE cs.course_id = ? AND cs.skill_id = ?
         LIMIT 1`,
        [courseId, skillId],
      );
      return rows[0] ?? null;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find course skill link",
        500,
        error,
      );
    }
  }

  async findByCourseId(courseId: string): Promise<ICourseSkill[]> {
    try {
      const [rows] = await pool.execute<CourseSkillRow[]>(
        `SELECT
          cs.course_id,
          cs.skill_id,
          cs.position,
          cs.created_at,
          s.name AS skill_name,
          c.title AS course_title
         FROM course_skills cs
         INNER JOIN skills s ON s.id = cs.skill_id
         INNER JOIN courses c ON c.id = cs.course_id
         WHERE cs.course_id = ?
         ORDER BY cs.position ASC`,
        [courseId],
      );
      return rows;
    } catch (error) {
      throw new RepositoryException(
        "Failed to find skills for course",
        500,
        error,
      );
    }
  }

  async getNextPosition(courseId: string): Promise<number> {
    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos
         FROM course_skills
         WHERE course_id = ?`,
        [courseId],
      );
      return Number(rows[0]?.next_pos ?? 1);
    } catch (error) {
      throw new RepositoryException(
        "Failed to calculate next skill position",
        500,
        error,
      );
    }
  }

  async create(item: ICourseSkill): Promise<ICourseSkill> {
    try {
      const position =
        item.position ?? (await this.getNextPosition(item.course_id));
      await pool.execute<ResultSetHeader>(
        `INSERT INTO course_skills (course_id, skill_id, position)
         VALUES (?, ?, ?)`,
        [item.course_id, item.skill_id, position],
      );
      return (
        (await this.findByCourseAndSkill(item.course_id, item.skill_id)) ?? {
          ...item,
          position,
        }
      );
    } catch (error) {
      throw new RepositoryException(
        "Failed to assign skill to course",
        500,
        error,
      );
    }
  }

  async update(
    id: string,
    item: Partial<ICourseSkill>,
  ): Promise<ICourseSkill | null> {
    if (!item.skill_id || item.position === undefined) {
      return this.findById(id);
    }

    try {
      await pool.execute<ResultSetHeader>(
        `UPDATE course_skills
         SET position = ?
         WHERE course_id = ? AND skill_id = ?`,
        [item.position, id, item.skill_id],
      );
      return this.findByCourseAndSkill(id, item.skill_id);
    } catch (error) {
      throw new RepositoryException(
        "Failed to update course skill position",
        500,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM course_skills WHERE course_id = ?",
        [id],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to remove course skills",
        500,
        error,
      );
    }
  }

  async deleteByCourseAndSkill(
    courseId: string,
    skillId: string,
  ): Promise<boolean> {
    try {
      const [result] = await pool.execute<ResultSetHeader>(
        "DELETE FROM course_skills WHERE course_id = ? AND skill_id = ?",
        [courseId, skillId],
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new RepositoryException(
        "Failed to remove skill from course",
        500,
        error,
      );
    }
  }
}

export default CourseSkillRepository;
