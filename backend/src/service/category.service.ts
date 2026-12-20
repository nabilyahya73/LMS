import crypto from "crypto";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import { s3Client, BUCKET_NAME, PUBLIC_DOMAIN } from "../config/s3.js";
import type {
  ICategory,
  ICreateCategory,
  IUpdateCategory,
} from "../repository/interfaces/ICategory.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";

export class CategoryService {
  private async uploadImageToR2(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
  ): Promise<string> {
    try {
      const fileExtension = originalFilename.split(".").pop() || "jpg";
      const fileName = `categories/${crypto.randomUUID()}.${fileExtension}`;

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
        "Failed to upload image to R2 storage",
        500,
        error,
      );
    }
  }

  private async deleteImageFromR2(imageUrl: string): Promise<void> {
    try {
      if (!imageUrl) return;
      const urlParts = imageUrl.split("/");
      const key = `${urlParts[urlParts.length - 2]}/${urlParts[urlParts.length - 1]}`;

      const command = new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      });

      await s3Client.send(command);
    } catch (error) {
      console.error("Failed to delete old image from R2:", error);
    }
  }

  async getAllCategories(): Promise<ICategory[]> {
    return await RepositoryFactory.create("category").findAll();
  }

  async getCategoryById(id: string): Promise<ICategory> {
    const category = await RepositoryFactory.create("category").findById(id);
    if (!category) {
      throw new RepositoryException("Category not found", 404);
    }
    return category;
  }

  async createCategory(
    data: ICreateCategory,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<ICategory> {
    let imageUrl = data.image_url ?? "";

    if (file) {
      imageUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
    }

    const newCategory: ICategory = {
      id: crypto.randomUUID(),
      name: data.name,
      description: data.description ?? null,
      image_url: imageUrl,
      created_at: new Date(),
      updated_at: new Date(),
    };

    return await RepositoryFactory.create("category").create(newCategory);
  }

  async updateCategory(
    id: string,
    data: IUpdateCategory,
    file?: { buffer: Buffer; originalname: string; mimetype: string },
  ): Promise<ICategory> {
    const existing = await RepositoryFactory.create("category").findById(id);
    if (!existing) {
      throw new RepositoryException("Category not found", 404);
    }

    let imageUrl = data.image_url;

    if (file) {
      imageUrl = await this.uploadImageToR2(
        file.buffer,
        file.originalname,
        file.mimetype,
      );

      if (existing.image_url && existing.image_url.startsWith(PUBLIC_DOMAIN)) {
        await this.deleteImageFromR2(existing.image_url);
      }
    }

    const updatePayload = {
      ...data,
      ...(imageUrl !== undefined && { image_url: imageUrl }),
    };

    const updated = await RepositoryFactory.create("category").update(
      id,
      updatePayload,
    );
    if (!updated) {
      throw new RepositoryException("Failed to update category", 500);
    }

    return updated;
  }

  async deleteCategory(id: string): Promise<boolean> {
    const existing = await RepositoryFactory.create("category").findById(id);
    if (!existing) {
      throw new RepositoryException("Category not found", 404);
    }

    if (existing.image_url && existing.image_url.startsWith(PUBLIC_DOMAIN)) {
      await this.deleteImageFromR2(existing.image_url);
    }

    return await RepositoryFactory.create("category").delete(id);
  }
}

export default CategoryService;
