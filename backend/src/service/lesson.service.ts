import crypto from "crypto";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import { s3Client, BUCKET_NAME, PUBLIC_DOMAIN } from "../config/s3.js";
import type {
  ILesson,
  ICreateLesson,
  IUpdateLesson,
} from "../repository/interfaces/ILesson.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";

export class LessonService {
  private async uploadVideoToR2(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
  ): Promise<string> {
    try {
      const fileExtension = originalFilename.split(".").pop() || "mp4";
      const fileName = `lessons/${crypto.randomUUID()}.${fileExtension}`;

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
        "Failed to upload lesson video to R2 storage",
        500,
        error,
      );
    }
  }

  private async deleteVideoFromR2(videoUrl: string): Promise<void> {
    try {
      if (!videoUrl) return;
      const urlObj = new URL(videoUrl);
      const key = urlObj.pathname.startsWith("/")
        ? urlObj.pathname.substring(1)
        : urlObj.pathname;

      const command = new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      });

      await s3Client.send(command);
    } catch (error) {
      console.error("Failed to delete old lesson video from R2:", error);
    }
  }

  async getAllLessons(): Promise<ILesson[]> {
    return await RepositoryFactory.create("lesson").findAll();
  }

  async getLessonsByCourseId(courseId: string): Promise<ILesson[]> {
    const course = await RepositoryFactory.create("course").findById(courseId);
    if (!course) {
      throw new RepositoryException("Course not found", 404);
    }
    return await RepositoryFactory.create("lesson").findByCourseId(courseId);
  }

  async getLessonById(id: string): Promise<ILesson> {
    const lesson = await RepositoryFactory.create("lesson").findById(id);
    if (!lesson) {
      throw new RepositoryException("Lesson not found", 404);
    }
    return lesson;
  }

  async createLesson(
    data: ICreateLesson,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<ILesson> {
    const course = await RepositoryFactory.create("course").findById(
      data.course_id,
    );
    if (!course) {
      throw new RepositoryException("Course not found", 404);
    }

    let videoUrl = data.video_url ?? "";

    if (file) {
      videoUrl = await this.uploadVideoToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
    }

    if (!videoUrl) {
      throw new RepositoryException(
        "Lesson video URL or file is required",
        400,
      );
    }

    const newLesson: ILesson = {
      id: crypto.randomUUID(),
      course_id: data.course_id,
      title: data.title,
      description: data.description ?? null,
      video_url: videoUrl,
      duration_seconds: data.duration_seconds
        ? Number(data.duration_seconds)
        : null,
      position: Number(data.position),
      is_preview: data.is_preview ? true : false,
      created_at: new Date(),
      updated_at: new Date(),
    };

    return await RepositoryFactory.create("lesson").create(newLesson);
  }

  async updateLesson(
    id: string,
    data: IUpdateLesson,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<ILesson> {
    const existingLesson =
      await RepositoryFactory.create("lesson").findById(id);
    if (!existingLesson) {
      throw new RepositoryException("Lesson not found", 404);
    }

    if (data.course_id) {
      const course = await RepositoryFactory.create("course").findById(
        data.course_id,
      );
      if (!course) {
        throw new RepositoryException("Course not found", 404);
      }
    }

    let videoUrl = data.video_url;

    if (file) {
      videoUrl = await this.uploadVideoToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );

      if (
        existingLesson.video_url &&
        existingLesson.video_url.startsWith(PUBLIC_DOMAIN)
      ) {
        await this.deleteVideoFromR2(existingLesson.video_url);
      }
    }

    const updatePayload = {
      ...data,
      ...(videoUrl !== undefined && { video_url: videoUrl }),
      ...(data.duration_seconds !== undefined && {
        duration_seconds: data.duration_seconds
          ? Number(data.duration_seconds)
          : null,
      }),
      ...(data.position !== undefined && { position: Number(data.position) }),
      ...(data.is_preview !== undefined && {
        is_preview: Boolean(data.is_preview),
      }),
    };

    const updated = await RepositoryFactory.create("lesson").update(
      id,
      updatePayload,
    );
    if (!updated) {
      throw new RepositoryException("Failed to update lesson", 500);
    }

    return updated;
  }

  async deleteLesson(id: string): Promise<boolean> {
    const existingLesson =
      await RepositoryFactory.create("lesson").findById(id);
    if (!existingLesson) {
      throw new RepositoryException("Lesson not found", 404);
    }

    if (
      existingLesson.video_url &&
      existingLesson.video_url.startsWith(PUBLIC_DOMAIN)
    ) {
      await this.deleteVideoFromR2(existingLesson.video_url);
    }

    return await RepositoryFactory.create("lesson").delete(id);
  }
}

export default LessonService;
