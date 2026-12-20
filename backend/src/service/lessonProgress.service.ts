import RepositoryFactory from "../repository/RepositoryFactory.js";
import type {
  ILessonProgress,
  IUpsertLessonProgressDto,
} from "../repository/interfaces/ILessonProgress.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

export class LessonProgressService {
  async getAllProgress(): Promise<ILessonProgress[]> {
    try {
      return await RepositoryFactory.create("lesson_progress").findAll();
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.getAllProgress] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async getProgressById(id: string): Promise<ILessonProgress> {
    try {
      const progress =
        await RepositoryFactory.create("lesson_progress").findById(id);
      if (!progress) {
        throw new ServiceException(
          `[LessonProgressService.getProgressById] Progress record '${id}' not found.`,
          404,
        );
      }
      return progress;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.getProgressById] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async getProgressByEnrollment(
    enrollmentId: string,
  ): Promise<ILessonProgress[]> {
    try {
      return await RepositoryFactory.create(
        "lesson_progress",
      ).findByEnrollmentId(enrollmentId);
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.getProgressByEnrollment] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async getStudentCourseProgress(
    studentId: string,
    courseId: string,
  ): Promise<ILessonProgress[]> {
    try {
      return await RepositoryFactory.create(
        "lesson_progress",
      ).findByStudentAndCourse(studentId, courseId);
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.getStudentCourseProgress] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async saveProgress(
    studentId: string,
    data: IUpsertLessonProgressDto,
  ): Promise<ILessonProgress> {
    if (!data.enrollment_id || !data.lesson_id) {
      throw new ServiceException(
        `[LessonProgressService.saveProgress] Validation failed: enrollment_id and lesson_id are required.`,
        400,
      );
    }

    try {
      const enrollmentRepo = RepositoryFactory.create("enrollment");
      const progressRepo = RepositoryFactory.create("lesson_progress");
      const lessonRepo = RepositoryFactory.create("lesson");

      const enrollment = await enrollmentRepo.findById(data.enrollment_id);
      if (!enrollment) {
        throw new ServiceException(
          `[LessonProgressService.saveProgress] Enrollment not found.`,
          404,
        );
      }
      if (enrollment.student_id !== studentId) {
        throw new ServiceException(
          `[LessonProgressService.saveProgress] Unauthorized access to enrollment.`,
          403,
        );
      }

      const progress = await progressRepo.upsert(data);

      if (data.is_completed) {
        const allLessons = await lessonRepo.findAll();
        const courseLessons = allLessons.filter(
          (l: any) => l.course_id === enrollment.course_id,
        );
        const enrollmentProgress = await progressRepo.findByEnrollmentId(
          data.enrollment_id,
        );
        const completedCount = enrollmentProgress.filter((p) =>
          Boolean(p.is_completed),
        ).length;

        if (
          courseLessons.length > 0 &&
          completedCount >= courseLessons.length
        ) {
          await enrollmentRepo.update(data.enrollment_id, {
            status: "COMPLETED",
          });
        }
      }

      return progress;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.saveProgress] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async updateProgress(
    id: string,
    data: Partial<ILessonProgress>,
  ): Promise<ILessonProgress> {
    try {
      const updated = await RepositoryFactory.create("lesson_progress").update(
        id,
        data,
      );
      if (!updated) {
        throw new ServiceException(
          `[LessonProgressService.updateProgress] Progress record '${id}' not found.`,
          404,
        );
      }
      return updated;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.updateProgress] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async deleteProgress(id: string): Promise<boolean> {
    try {
      const deleted =
        await RepositoryFactory.create("lesson_progress").delete(id);
      if (!deleted) {
        throw new ServiceException(
          `[LessonProgressService.deleteProgress] Progress record '${id}' not found.`,
          404,
        );
      }
      return deleted;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[LessonProgressService.deleteProgress] Unexpected error: ${error.message}`,
        500,
      );
    }
  }
}

export default LessonProgressService;
