import { pool } from "../config/db.js";
import type {
  ILesson,
  IUpdateLesson,
} from "./interfaces/ILesson.js";

export class LessonRepository {
  async findAll(): Promise<ILesson[]> {
    const [rows] = await pool.query(
      "SELECT * FROM lessons ORDER BY position ASC",
    );
    return rows as ILesson[];
  }

  async findByCourseId(courseId: string): Promise<ILesson[]> {
    const [rows] = await pool.query(
      "SELECT * FROM lessons WHERE course_id = ? ORDER BY position ASC",
      [courseId],
    );
    return rows as ILesson[];
  }

  async findById(id: string): Promise<ILesson | null> {
    const [rows]: any = await pool.query("SELECT * FROM lessons WHERE id = ?", [
      id,
    ]);
    return rows.length > 0 ? (rows[0] as ILesson) : null;
  }

  async create(lessonData: ILesson): Promise<ILesson> {
    await pool.query(
      `INSERT INTO lessons (id, course_id, title, description, video_url, duration_seconds, position, is_preview, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lessonData.id,
        lessonData.course_id,
        lessonData.title,
        lessonData.description,
        lessonData.video_url,
        lessonData.duration_seconds,
        lessonData.position,
        lessonData.is_preview ? 1 : 0,
        lessonData.created_at,
        lessonData.updated_at,
      ],
    );
    return lessonData;
  }

  async update(id: string, updateData: IUpdateLesson): Promise<ILesson | null> {
    const fields: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(key === "is_preview" ? (value ? 1 : 0) : value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push("updated_at = ?");
    values.push(new Date());
    values.push(id);

    await pool.query(
      `UPDATE lessons SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const [result]: any = await pool.query("DELETE FROM lessons WHERE id = ?", [
      id,
    ]);
    return result.affectedRows > 0;
  }
}

export default LessonRepository;
