import { randomUUID } from "node:crypto";
import PackageRepository from "../repository/PackageRepository.js";
import PackageCourseRepository from "../repository/PackageCourseRepository.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
function slugify(text) {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
class PackageService {
    packageRepo = new PackageRepository();
    packageCourseRepo = new PackageCourseRepository();
    async getAllPackages(onlyPublished = false) {
        try {
            const packages = onlyPublished
                ? await this.packageRepo.findPublished()
                : await this.packageRepo.findAll();
            return Promise.all(packages.map(async (pkg) => ({
                ...pkg,
                courses: await this.packageRepo.findCoursesByPackageId(pkg.id),
            })));
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to fetch packages: ${error.message}`, 500);
        }
    }
    async getPackageById(id) {
        try {
            const pkg = await this.packageRepo.findById(id);
            if (!pkg) {
                throw new ServiceException(`Package with ID '${id}' not found`, 404);
            }
            return pkg;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to fetch package: ${error.message}`, 500);
        }
    }
    async getPackageBySlug(slug) {
        try {
            const pkg = await this.packageRepo.findBySlug(slug);
            if (!pkg) {
                throw new ServiceException(`Package '${slug}' not found`, 404);
            }
            return pkg;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to fetch package: ${error.message}`, 500);
        }
    }
    async createPackage(input) {
        try {
            if (!input.title?.trim() || !input.description?.trim()) {
                throw new ServiceException("Title and description are required to create a package", 400);
            }
            const price = Number(input.price ?? 0);
            if (Number.isNaN(price) || price < 0) {
                throw new ServiceException("Package price must be a non-negative number", 400);
            }
            const baseSlug = slugify(input.slug?.trim() || input.title);
            const existingSlug = await this.packageRepo.findBySlug(baseSlug);
            const finalSlug = existingSlug
                ? `${baseSlug}-${randomUUID().slice(0, 6)}`
                : baseSlug;
            const packageId = randomUUID();
            const newPackage = {
                id: packageId,
                created_by: input.created_by ?? null,
                discount_id: input.discount_id || null,
                title: input.title.trim(),
                slug: finalSlug,
                description: input.description.trim(),
                thumbnail_url: input.thumbnail_url || null,
                price,
                status: input.status ?? "DRAFT",
                created_at: new Date(),
                updated_at: new Date(),
            };
            await this.packageRepo.create(newPackage);
            if (Array.isArray(input.course_ids) && input.course_ids.length > 0) {
                await this.packageCourseRepo.replacePackageCourses(packageId, input.course_ids);
            }
            return this.getPackageById(packageId);
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to create package: ${error.message}`, 500);
        }
    }
    async updatePackage(id, input) {
        try {
            const existing = await this.packageRepo.findById(id);
            if (!existing) {
                throw new ServiceException(`Package with ID '${id}' not found`, 404);
            }
            const updateData = {};
            if (input.title !== undefined) {
                if (!input.title.trim()) {
                    throw new ServiceException("Title cannot be empty", 400);
                }
                updateData.title = input.title.trim();
            }
            if (input.slug !== undefined) {
                const cleanSlug = slugify(input.slug);
                if (cleanSlug !== existing.slug) {
                    const slugOwner = await this.packageRepo.findBySlug(cleanSlug);
                    if (slugOwner && slugOwner.id !== id) {
                        throw new ServiceException("Slug is already in use", 409);
                    }
                    updateData.slug = cleanSlug;
                }
            }
            if (input.description !== undefined) {
                updateData.description = input.description.trim();
            }
            if (input.thumbnail_url !== undefined) {
                updateData.thumbnail_url = input.thumbnail_url;
            }
            if (input.discount_id !== undefined) {
                updateData.discount_id = input.discount_id || null;
            }
            if (input.price !== undefined) {
                const price = Number(input.price);
                if (Number.isNaN(price) || price < 0) {
                    throw new ServiceException("Package price must be a non-negative number", 400);
                }
                updateData.price = price;
            }
            if (input.status !== undefined) {
                updateData.status = input.status;
            }
            await this.packageRepo.update(id, updateData);
            if (Array.isArray(input.course_ids)) {
                await this.packageCourseRepo.replacePackageCourses(id, input.course_ids);
            }
            return this.getPackageById(id);
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to update package: ${error.message}`, 500);
        }
    }
    async deletePackage(id) {
        try {
            const existing = await this.packageRepo.findById(id);
            if (!existing) {
                throw new ServiceException(`Package with ID '${id}' not found`, 404);
            }
            const deleted = await this.packageRepo.delete(id);
            if (!deleted) {
                throw new ServiceException("Failed to delete package", 500);
            }
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to delete package: ${error.message}`, 500);
        }
    }
}
export default PackageService;
//# sourceMappingURL=package.service.js.map