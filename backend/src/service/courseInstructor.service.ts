import CourseInstructorRepository from "../repository/CourseInstructorRepository.js";
import type ICourseInstructor from "../repository/interfaces/ICourseInstructor.js";
import type { IAssignInstructorDto } from "../repository/interfaces/ICourseInstructor.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

export class CourseInstructorService {
  private repository = new CourseInstructorRepository();

  async getAllAssignments() {
    try {
      return await this.repository.findAll();
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[CourseInstructorService.getAllAssignments] ${error.message}`,
        500,
      );
    }
  }

  async assignInstructor(data: IAssignInstructorDto) {
    try {
      if (!data.course_id || !data.instructor_id) {
        throw new ServiceException(
          "course_id and instructor_id are required.",
          400,
        );
      }

      const existing = await this.repository.findByCourseAndInstructor(
        data.course_id,
        data.instructor_id,
      );
      if (existing) {
        throw new ServiceException(
          "This instructor is already assigned to this course.",
          409,
        );
      }

      const newAssignment: ICourseInstructor = {
        course_id: data.course_id,
        instructor_id: data.instructor_id,
      };

      await this.repository.create(newAssignment);
      return newAssignment;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[CourseInstructorService.assignInstructor] ${error.message}`,
        500,
      );
    }
  }

  async removeAssignment(course_id: string, instructor_id: string) {
    try {
      const existing = await this.repository.findByCourseAndInstructor(
        course_id,
        instructor_id,
      );
      if (!existing) {
        throw new ServiceException("Assignment not found.", 404);
      }

      const deleted = await this.repository.delete(course_id, instructor_id);
      if (!deleted) {
        throw new ServiceException(
          "Failed to remove instructor assignment.",
          500,
        );
      }
      return true;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[CourseInstructorService.removeAssignment] ${error.message}`,
        500,
      );
    }
  }
}

export default CourseInstructorService;
