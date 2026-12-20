import crypto from "crypto";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

import RepositoryFactory from "../repository/RepositoryFactory.js";
import { s3Client, BUCKET_NAME, PUBLIC_DOMAIN } from "../config/s3.js";

import type {
  ICourse,
  ICreateCourse,
  IUpdateCourse,
} from "../repository/interfaces/ICourse.js";

import RepositoryException from "../utils/exceptions/repositoryException.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

export class CourseService {
  private async uploadImageToR2(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
  ): Promise<string> {
    try {
      const fileExtension = originalFilename.split(".").pop() || "jpg";
      const fileName = `courses/${crypto.randomUUID()}.${fileExtension}`;

      const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileName,
        Body: fileBuffer,
        ContentType: mimeType,
      });

      await s3Client.send(command);

      return `${PUBLIC_DOMAIN}/${fileName}`;
    } catch (error) {
      throw new RepositoryException(
        "Failed to upload thumbnail to R2 storage",
        500,
        error,
      );
    }
  }

  private async deleteImageFromR2(imageUrl: string): Promise<void> {
    try {
      if (!imageUrl) return;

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
      console.error("Failed to delete old thumbnail from R2:", error);
    }
  }

  async getAllCourses(): Promise<ICourse[]> {
    return await RepositoryFactory.create("course").findAll();
  }

  async getCourseById(id: string): Promise<ICourse> {
    const course = await RepositoryFactory.create("course").findById(id);

    if (!course) {
      throw new ServiceException("Course not found", 404);
    }

    return course;
  }

  async getCourseBySlug(slug: string): Promise<ICourse> {
    const course = await RepositoryFactory.create("course").findBySlug(slug);

    if (!course) {
      throw new ServiceException("Course not found", 404);
    }

    return course;
  }

  async createCourse(
    data: ICreateCourse,
    file?: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
    },
  ): Promise<ICourse> {
    const normalizedDiscountId = data.discount_id?.trim() || null;

    if (normalizedDiscountId) {
      const discount =
        await RepositoryFactory.create("discount").findById(
          normalizedDiscountId,
        );

      if (!discount) {
        throw new ServiceException("Provided discount ID does not exist", 400);
      }
    }

    let thumbnailUrl = data.thumbnail_url ?? "";

    if (file) {
      thumbnailUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
    }

    const newCourse: ICourse = {
      id: crypto.randomUUID(),
      category_id: data.category_id,
      discount_id: normalizedDiscountId,
      title: data.title,
      slug: data.slug,
      description: data.description ?? null,
      thumbnail_url: thumbnailUrl || null,
      price: data.price,
      status: data.status ?? "DRAFT",
      created_at: new Date(),
      updated_at: new Date(),
    };

    return await RepositoryFactory.create("course").create(newCourse);
  }

  async updateCourse(
    id: string,
    data: IUpdateCourse,
    file?: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
    },
  ): Promise<ICourse> {
    const existingCourse =
      await RepositoryFactory.create("course").findById(id);

    if (!existingCourse) {
      throw new ServiceException("Course not found", 404);
    }

    const hasDiscountField = data.discount_id !== undefined;

    const normalizedDiscountId = hasDiscountField
      ? data.discount_id?.trim() || null
      : undefined;

    if (normalizedDiscountId) {
      const discount =
        await RepositoryFactory.create("discount").findById(
          normalizedDiscountId,
        );

      if (!discount) {
        throw new ServiceException("Provided discount ID does not exist", 400);
      }
    }

    let thumbnailUrl = data.thumbnail_url;

    if (file) {
      thumbnailUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );

      if (
        existingCourse.thumbnail_url &&
        existingCourse.thumbnail_url.startsWith(PUBLIC_DOMAIN)
      ) {
        await this.deleteImageFromR2(existingCourse.thumbnail_url);
      }
    }

    const { discount_id: _discountId, ...restData } = data;

    const updatePayload: Partial<ICourse> = {
      ...(restData.category_id !== undefined && {
        category_id: restData.category_id,
      }),
      ...(restData.title !== undefined && { title: restData.title }),
      ...(restData.slug !== undefined && { slug: restData.slug }),
      ...(restData.description !== undefined && {
        description: restData.description,
      }),
      ...(restData.price !== undefined && { price: restData.price }),
      ...(restData.status !== undefined && { status: restData.status }),
      ...(thumbnailUrl !== undefined && {
        thumbnail_url: thumbnailUrl,
      }),
    };

    if (hasDiscountField) {
      updatePayload.discount_id = normalizedDiscountId!;
    }

    const updatedCourse = await RepositoryFactory.create("course").update(
      id,
      updatePayload,
    );

    if (!updatedCourse) {
      throw new ServiceException("Failed to update course", 500);
    }

    return updatedCourse;
  }

  async deleteCourse(id: string): Promise<boolean> {
    const existingCourse =
      await RepositoryFactory.create("course").findById(id);

    if (!existingCourse) {
      throw new ServiceException("Course not found", 404);
    }

    if (
      existingCourse.thumbnail_url &&
      existingCourse.thumbnail_url.startsWith(PUBLIC_DOMAIN)
    ) {
      await this.deleteImageFromR2(existingCourse.thumbnail_url);
    }

    return await RepositoryFactory.create("course").delete(id);
  }
}

export default CourseService;
