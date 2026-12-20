import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME, PUBLIC_DOMAIN } from "../config/s3.js";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import type {
  IInstructorProfile,
  ICreateInstructorDto,
  IUpdateInstructorDto,
} from "../repository/interfaces/IInstructor.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
import { pool } from "../config/db.js";

const SALT_ROUNDS = 12;

export class InstructorService {
  private async uploadImageToR2(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
  ): Promise<string> {
    try {
      const fileExtension = originalFilename.split(".").pop() || "jpg";
      const fileName = `instructors/${randomUUID()}.${fileExtension}`;

      const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileName,
        Body: fileBuffer,
        ContentType: mimeType,
      });

      await s3Client.send(command);
      return `${PUBLIC_DOMAIN}/${fileName}`;
    } catch (error: any) {
      throw new ServiceException(
        `[InstructorService.uploadImageToR2] R2 Upload failed: ${error.message}`,
        500,
      );
    }
  }

  private async deleteImageFromR2(imageUrl: string): Promise<void> {
    try {
      if (!imageUrl || !imageUrl.startsWith(PUBLIC_DOMAIN)) return;
      const urlObj = new URL(imageUrl);
      const key = urlObj.pathname.startsWith("/")
        ? urlObj.pathname.substring(1)
        : urlObj.pathname;

      const command = new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      });
      await s3Client.send(command);
    } catch (error) {
      console.error(
        "[InstructorService.deleteImageFromR2] Failed to delete old image from R2:",
        error,
      );
    }
  }

  async getAllInstructors(): Promise<IInstructorProfile[]> {
    try {
      return await RepositoryFactory.create("instructor").findAll();
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[InstructorService.getAllInstructors] Unexpected error: ${error.message}`,
        500,
      );
    }
  }

  async getInstructorById(id: string): Promise<IInstructorProfile> {
    try {
      const instructor =
        await RepositoryFactory.create("instructor").findById(id);
      if (!instructor) {
        throw new ServiceException(
          `[InstructorService.getInstructorById] Instructor with ID '${id}' not found.`,
          404,
        );
      }
      return instructor;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[InstructorService.getInstructorById] Unexpected error for ID ${id}: ${error.message}`,
        500,
      );
    }
  }

  async createInstructor(
    data: ICreateInstructorDto,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<IInstructorProfile> {
    if (!data.full_name || !data.email || !data.password) {
      throw new ServiceException(
        `[InstructorService.createInstructor] Validation failed: full_name, email, and password are required.`,
        400,
      );
    }

    const email = data.email.trim().toLowerCase();
    const existingUser =
      await RepositoryFactory.create("user").findByEmail(email);
    if (existingUser) {
      throw new ServiceException(
        `[InstructorService.createInstructor] Registration failed: Email '${email}' is already in use.`,
        409,
      );
    }

    let profileImageUrl: string | null = data.profile_image ?? null;
    if (file) {
      profileImageUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
    }

    const userId = randomUUID();
    const instructorId = randomUUID();
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert into base users table with role 'TEACHER'
      await connection.query(
        `INSERT INTO users (id, full_name, email, password_hash, role, is_active, created_at, updated_at) 
         VALUES (?, ?, ?, ?, 'TEACHER', 1, NOW(), NOW())`,
        [userId, data.full_name, email, passwordHash],
      );

      // 2. Insert into instructors table linked by user_id
      await connection.query(
        `INSERT INTO instructors (id, user_id, bio, profile_image, created_at, updated_at) 
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [instructorId, userId, data.bio ?? null, profileImageUrl],
      );

      await connection.commit();
      return await this.getInstructorById(instructorId);
    } catch (error: any) {
      await connection.rollback();
      if (profileImageUrl) await this.deleteImageFromR2(profileImageUrl);
      throw new ServiceException(
        `[InstructorService.createInstructor] Transaction failed: ${error.message}`,
        500,
      );
    } finally {
      connection.release();
    }
  }

  async updateInstructor(
    id: string,
    data: IUpdateInstructorDto,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<IInstructorProfile> {
    const instructor = await this.getInstructorById(id);

    let profileImageUrl = instructor.profile_image;
    if (file) {
      profileImageUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
      if (instructor.profile_image) {
        await this.deleteImageFromR2(instructor.profile_image);
      }
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      if (
        data.full_name ||
        data.email ||
        data.password ||
        data.is_active !== undefined
      ) {
        const userFields: string[] = [];
        const userValues: any[] = [];

        if (data.full_name) {
          userFields.push("full_name = ?");
          userValues.push(data.full_name);
        }
        if (data.email) {
          const email = data.email.trim().toLowerCase();
          userFields.push("email = ?");
          userValues.push(email);
        }
        if (data.password && data.password.trim() !== "") {
          const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
          userFields.push("password_hash = ?");
          userValues.push(passwordHash);
        }
        if (data.is_active !== undefined) {
          userFields.push("is_active = ?");
          userValues.push(data.is_active ? 1 : 0);
        }

        userFields.push("updated_at = NOW()");
        userValues.push(instructor.user_id);

        await connection.query(
          `UPDATE users SET ${userFields.join(", ")} WHERE id = ?`,
          userValues,
        );
      }

      if (data.bio !== undefined || file) {
        await connection.query(
          `UPDATE instructors SET bio = ?, profile_image = ?, updated_at = NOW() WHERE id = ?`,
          [
            data.bio !== undefined ? data.bio : instructor.bio,
            profileImageUrl,
            id,
          ],
        );
      }

      await connection.commit();
      return await this.getInstructorById(id);
    } catch (error: any) {
      await connection.rollback();
      throw new ServiceException(
        `[InstructorService.updateInstructor] Failed to update instructor ID ${id}: ${error.message}`,
        500,
      );
    } finally {
      connection.release();
    }
  }

  async deleteInstructor(id: string): Promise<boolean> {
    return await RepositoryFactory.create("instructor").delete(id);
  }
}

export default InstructorService;
