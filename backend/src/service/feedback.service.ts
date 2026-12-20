import { randomUUID } from "node:crypto";
import type IFeedback from "../repository/interfaces/IFeedback.js";
import type {
  ICreateFeedbackDto,
  IUpdateFeedbackDto,
} from "../repository/interfaces/IFeedback.js";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

class FeedbackService {
  async getAllFeedback() {
    try {
      const feedbackList = await RepositoryFactory.create("feedback").findAll();
      return feedbackList;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to retrieve feedback: ${error.message}`,
        500,
      );
    }
  }

  async getFeedbackById(id: string) {
    try {
      const feedback = await RepositoryFactory.create("feedback").findById(id);
      if (!feedback) {
        throw new ServiceException(`Feedback with ID '${id}' not found`, 404);
      }
      return feedback;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to retrieve feedback: ${error.message}`,
        500,
      );
    }
  }

  async createFeedback(studentId: string, input: ICreateFeedbackDto) {
    try {
      if (!input.course_id || input.rating === undefined) {
        throw new ServiceException(
          "Missing required fields: course_id and rating are required",
          400,
        );
      }

      if (input.rating < 1 || input.rating > 5) {
        throw new ServiceException("Rating must be between 1 and 5", 400);
      }

      const existing = await RepositoryFactory.create(
        "feedback",
      ).findByStudentAndCourse(studentId, input.course_id);
      if (existing) {
        throw new ServiceException(
          "You have already submitted feedback for this course",
          409,
        );
      }

      const newFeedback: IFeedback = {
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
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to create feedback: ${error.message}`,
        500,
      );
    }
  }

  async updateFeedback(
    id: string,
    studentId: string,
    userRole: string,
    input: IUpdateFeedbackDto,
  ) {
    try {
      const feedback = await RepositoryFactory.create("feedback").findById(id);
      if (!feedback) {
        throw new ServiceException(`Feedback with ID '${id}' not found`, 404);
      }

      if (userRole !== "ADMIN" && feedback.student_id !== studentId) {
        throw new ServiceException("Unauthorized to update this feedback", 403);
      }

      if (
        input.rating !== undefined &&
        (input.rating < 1 || input.rating > 5)
      ) {
        throw new ServiceException("Rating must be between 1 and 5", 400);
      }

      const updateData: Partial<IFeedback> = {};
      if (input.rating !== undefined) updateData.rating = input.rating;
      if (input.comment !== undefined) updateData.comment = input.comment;

      const updated = await RepositoryFactory.create("feedback").update(
        id,
        updateData,
      );
      if (!updated) {
        throw new ServiceException("Failed to update feedback", 500);
      }

      return updated;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to update feedback: ${error.message}`,
        500,
      );
    }
  }

  async deleteFeedback(id: string, studentId: string, userRole: string) {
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
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to delete feedback: ${error.message}`,
        500,
      );
    }
  }
}

export default FeedbackService;
