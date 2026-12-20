import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import type {
  ICreateEnrollmentRequestDto,
  IEnrollmentRequest,
  IEnrollmentRequestWithDetails,
  IReviewEnrollmentRequestDto,
} from "../repository/interfaces/IEnrollmentRequest.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

const SALT_ROUNDS = 12;

function sanitizeRequest(row: IEnrollmentRequestWithDetails) {
  const { password_hash: _passwordHash, ...safeRequest } = row;
  return safeRequest;
}

function getErrorStatus(error: unknown): number {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof (error as { statusCode?: unknown }).statusCode === "number"
  ) {
    return (error as { statusCode: number }).statusCode;
  }
  return 500;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

class EnrollmentRequestService {
  private getRepo() {
    return RepositoryFactory.create("enrollmentRequest");
  }

  async createRequest(input: ICreateEnrollmentRequestDto) {
    try {
      const fullName = input.full_name?.trim();
      const email = input.email?.trim().toLowerCase();
      const password = input.password;
      const courseId = input.course_id?.trim() || null;
      const packageId = input.package_id?.trim() || null;

      if (!fullName || !email || !password || (!courseId && !packageId)) {
        throw new ServiceException(
          "full_name, email, password, and either course_id or package_id are required",
          400,
        );
      }

      if (courseId && packageId) {
        throw new ServiceException(
          "Provide either course_id or package_id, not both",
          400,
        );
      }

      if (password.length < 6) {
        throw new ServiceException(
          "Password must be at least 6 characters long",
          400,
        );
      }

      const repo = this.getRepo();

      if (courseId) {
        const course =
          await RepositoryFactory.create("course").findById(courseId);
        if (!course) {
          throw new ServiceException("Target course not found", 404);
        }

        const existing = await repo.findByEmailAndCourse(email, courseId);
        if (existing) {
          if (existing.status === "PENDING") {
            throw new ServiceException(
              "An enrollment request for this course is already pending review",
              409,
            );
          }
          if (existing.status === "APPROVED") {
            throw new ServiceException(
              "This email is already approved for this course",
              409,
            );
          }
        }
      } else if (packageId) {
        const pkg =
          await RepositoryFactory.create("package").findById(packageId);
        if (!pkg) {
          throw new ServiceException("Target package not found", 404);
        }

        const existing = await repo.findByEmailAndPackage(email, packageId);
        if (existing) {
          if (existing.status === "PENDING") {
            throw new ServiceException(
              "An enrollment request for this package is already pending review",
              409,
            );
          }
          if (existing.status === "APPROVED") {
            throw new ServiceException(
              "This email is already approved for this package",
              409,
            );
          }
        }
      }

      const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
      const newRequest: IEnrollmentRequest = {
        id: randomUUID(),
        full_name: fullName,
        email,
        password_hash,
        course_id: courseId,
        package_id: packageId,
        status: "PENDING",
        rejection_reason: null,
        reviewed_by: null,
        created_at: new Date(),
        reviewed_at: null,
      };

      const created = await repo.create(newRequest);
      return sanitizeRequest(created as IEnrollmentRequestWithDetails);
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        getErrorMessage(error, "Failed to submit enrollment request"),
        getErrorStatus(error),
      );
    }
  }

  async getAllRequests(statusFilter?: string) {
    try {
      const rows = await this.getRepo().findAll();
      const filtered =
        statusFilter &&
        ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter.toUpperCase())
          ? rows.filter((r) => r.status === statusFilter.toUpperCase())
          : rows;

      return filtered.map(sanitizeRequest);
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        getErrorMessage(error, "Failed to load enrollment requests"),
        getErrorStatus(error),
      );
    }
  }

  async approveRequest(requestId: string, adminId: string) {
    try {
      const result = await this.getRepo().approveRequest(requestId, adminId);
      return {
        request: sanitizeRequest(result.request),
        userId: result.userId,
        enrollmentId: result.enrollmentId,
        enrollmentIds: result.enrollmentIds,
      };
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        getErrorMessage(error, "Failed to approve enrollment request"),
        getErrorStatus(error),
      );
    }
  }

  async rejectRequest(
    requestId: string,
    adminId: string,
    input?: IReviewEnrollmentRequestDto,
  ) {
    try {
      const repo = this.getRepo();
      const existing = await repo.findById(requestId);
      if (!existing) {
        throw new ServiceException("Enrollment request not found", 404);
      }
      if (existing.status !== "PENDING") {
        throw new ServiceException(
          `Cannot reject a request with status '${existing.status}'`,
          409,
        );
      }

      const updated = await repo.update(requestId, {
        status: "REJECTED",
        rejection_reason: input?.rejection_reason?.trim() || null,
        reviewed_by: adminId,
        reviewed_at: new Date(),
      });

      if (!updated) {
        throw new ServiceException("Failed to reject enrollment request", 500);
      }

      return sanitizeRequest(updated as IEnrollmentRequestWithDetails);
    } catch (error: unknown) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        getErrorMessage(error, "Failed to reject enrollment request"),
        getErrorStatus(error),
      );
    }
  }
}

export default EnrollmentRequestService;
