import CourseInstructorRepository from "../repository/CourseInstructorRepository.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
export class CourseInstructorService {
    repository = new CourseInstructorRepository();
    async getAllAssignments() {
        try {
            return await this.repository.findAll();
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`[CourseInstructorService.getAllAssignments] ${error.message}`, 500);
        }
    }
    async assignInstructor(data) {
        try {
            if (!data.course_id || !data.instructor_id) {
                throw new ServiceException("course_id and instructor_id are required.", 400);
            }
            const existing = await this.repository.findByCourseAndInstructor(data.course_id, data.instructor_id);
            if (existing) {
                throw new ServiceException("This instructor is already assigned to this course.", 409);
            }
            const newAssignment = {
                course_id: data.course_id,
                instructor_id: data.instructor_id,
            };
            await this.repository.create(newAssignment);
            return newAssignment;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`[CourseInstructorService.assignInstructor] ${error.message}`, 500);
        }
    }
    async removeAssignment(course_id, instructor_id) {
        try {
            const existing = await this.repository.findByCourseAndInstructor(course_id, instructor_id);
            if (!existing) {
                throw new ServiceException("Assignment not found.", 404);
            }
            const deleted = await this.repository.delete(course_id, instructor_id);
            if (!deleted) {
                throw new ServiceException("Failed to remove instructor assignment.", 500);
            }
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`[CourseInstructorService.removeAssignment] ${error.message}`, 500);
        }
    }
}
export default CourseInstructorService;
//# sourceMappingURL=courseInstructor.service.js.map