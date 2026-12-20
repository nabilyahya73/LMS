import { randomUUID } from "node:crypto";
import type IFinancialAid from "../repository/interfaces/IFinancialAid";
import type {
  ICreateFinancialAidDto,
  FinancialAidStatus,
} from "../repository/interfaces/IFinancialAid";
import RepositoryFactory from "../repository/RepositoryFactory";
import ServiceException from "../utils/exceptions/repositoryException.js";

class FinancialAidService {
  async getAllRequests() {
    try {
      return await RepositoryFactory.create("financialAid").findAll();
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to retrieve financial aid requests: ${error.message}`,
        500,
      );
    }
  }

  async getRequestById(id: string) {
    try {
      const request =
        await RepositoryFactory.create("financialAid").findById(id);
      if (!request) {
        throw new ServiceException(
          `Financial aid request with ID '${id}' not found`,
          404,
        );
      }
      return request;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to retrieve financial aid request: ${error.message}`,
        500,
      );
    }
  }

  async createRequest(studentId: string, input: ICreateFinancialAidDto) {
    try {
      if (!input.course_id || !input.reason) {
        throw new ServiceException(
          "Missing required fields: course_id and reason are required",
          400,
        );
      }

      // Verify course exists
      const course = await RepositoryFactory.create("course").findById(
        input.course_id,
      );
      if (!course) {
        throw new ServiceException("Course not found", 404);
      }

      // Check for existing request for this student & course
      const existing = await (
        RepositoryFactory.create("financialAid") as any
      ).findByStudentAndCourse(studentId, input.course_id);
      if (existing) {
        throw new ServiceException(
          "You have already submitted a financial aid request for this course",
          409,
        );
      }

      const newRequest: IFinancialAid = {
        id: randomUUID(),
        student_id: studentId,
        course_id: input.course_id,
        reason: input.reason.trim(),
        status: "PENDING",
        reviewed_by: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      await RepositoryFactory.create("financialAid").create(newRequest);
      return newRequest;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to create financial aid request: ${error.message}`,
        500,
      );
    }
  }

  async reviewRequest(id: string, adminId: string, status: FinancialAidStatus) {
    try {
      if (!["APPROVED", "REJECTED"].includes(status)) {
        throw new ServiceException(
          "Invalid status. Must be APPROVED or REJECTED",
          400,
        );
      }

      const request =
        await RepositoryFactory.create("financialAid").findById(id);
      if (!request) {
        throw new ServiceException(
          `Financial aid request with ID '${id}' not found`,
          404,
        );
      }

      const updateData: Partial<IFinancialAid> = {
        status,
        reviewed_by: adminId,
      };

      const updated = await RepositoryFactory.create("financialAid").update(
        id,
        updateData,
      );
      if (!updated) {
        throw new ServiceException(
          "Failed to update financial aid request",
          500,
        );
      }

      return updated;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to review financial aid request: ${error.message}`,
        500,
      );
    }
  }

  async deleteRequest(id: string, userId: string, userRole: string) {
    try {
      const request =
        await RepositoryFactory.create("financialAid").findById(id);
      if (!request) {
        throw new ServiceException(
          `Financial aid request with ID '${id}' not found`,
          404,
        );
      }

      if (userRole !== "ADMIN" && request.student_id !== userId) {
        throw new ServiceException(
          "Unauthorized to delete this financial aid request",
          403,
        );
      }

      const deleted = await RepositoryFactory.create("financialAid").delete(id);
      if (!deleted) {
        throw new ServiceException(
          "Database failed to delete financial aid request",
          500,
        );
      }
      return true;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `Failed to delete financial aid request: ${error.message}`,
        500,
      );
    }
  }
}

export default FinancialAidService;
