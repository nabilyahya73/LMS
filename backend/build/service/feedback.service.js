import { randomUUID } from "node:crypto";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
class FeedbackService {
    async getAllFeedback() {
        try {
            const feedbackList = await RepositoryFactory.create("feedback").findAll();
            return feedbackList;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve feedback: ${error.message}`, 500);
        }
    }
    async getFeedbackById(id) {
        try {
            const feedback = await RepositoryFactory.create("feedback").findById(id);
            if (!feedback) {
                throw new ServiceException(`Feedback with ID '${id}' not found`, 404);
            }
            return feedback;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve feedback: ${error.message}`, 500);
        }
    }
    async createFeedback(studentId, input) {
        try {
            if (!input.course_id || input.rating === undefined) {
                throw new ServiceException("Missing required fields: course_id and rating are required", 400);
            }
            if (input.rating < 1 || input.rating > 5) {
                throw new ServiceException("Rating must be between 1 and 5", 400);
            }
            const existing = await RepositoryFactory.create("feedback").findByStudentAndCourse(studentId, input.course_id);
            if (existing) {
                throw new ServiceException("You have already submitted feedback for this course", 409);
            }
            const newFeedback = {
                id: randomUUID(),
                student_id: studentId,
                course_id: input.course_id,
                rating: input.rating,
                comment: input.comment ?? null,
                created_at: new Date(),
                updated_at: new Date(),
            };
            await RepositoryFactory.create("feedback").create(newFeedback);
            return newFeedback;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to create feedback: ${error.message}`, 500);
        }
    }
    async updateFeedback(id, studentId, userRole, input) {
        try {
            const feedback = await RepositoryFactory.create("feedback").findById(id);
            if (!feedback) {
                throw new ServiceException(`Feedback with ID '${id}' not found`, 404);
            }
            if (userRole !== "ADMIN" && feedback.student_id !== studentId) {
                throw new ServiceException("Unauthorized to update this feedback", 403);
            }
            if (input.rating !== undefined &&
                (input.rating < 1 || input.rating > 5)) {
                throw new ServiceException("Rating must be between 1 and 5", 400);
            }
            const updateData = {};
            if (input.rating !== undefined)
                updateData.rating = input.rating;
            if (input.comment !== undefined)
                updateData.comment = input.comment;
            const updated = await RepositoryFactory.create("feedback").update(id, updateData);
            if (!updated) {
                throw new ServiceException("Failed to update feedback", 500);
            }
            return updated;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to update feedback: ${error.message}`, 500);
        }
    }
    async deleteFeedback(id, studentId, userRole) {
        try {
            const feedback = await RepositoryFactory.create("feedback").findById(id);
            if (!feedback) {
                throw new ServiceException(`Feedback with ID '${id}' not found`, 404);
            }
            if (userRole !== "ADMIN" && feedback.student_id !== studentId) {
                throw new ServiceException("Unauthorized to delete this feedback", 403);
            }
            const deleted = await RepositoryFactory.create("feedback").delete(id);
            if (!deleted) {
                throw new ServiceException("Database failed to delete feedback", 500);
            }
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to delete feedback: ${error.message}`, 500);
        }
    }
}
export default FeedbackService;
//# sourceMappingURL=feedback.service.js.map