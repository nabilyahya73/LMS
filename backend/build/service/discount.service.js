import { randomUUID } from "node:crypto";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
class DiscountService {
    async getAllDiscounts() {
        try {
            const discountRepo = RepositoryFactory.create("discount");
            const rows = await discountRepo.findAll();
            return rows;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve discounts: ${error.message}`, 500);
        }
    }
    async getDiscountById(id) {
        try {
            const discount = await RepositoryFactory.create("discount").findById(id);
            if (!discount) {
                throw new ServiceException(`Discount with ID '${id}' not found`, 404);
            }
            return discount;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to retrieve discount: ${error.message}`, 500);
        }
    }
    async createDiscount(input) {
        try {
            if (!input.code || input.value === undefined || !input.discount_type) {
                throw new ServiceException("Missing required fields: code, value, and discount_type are required", 400);
            }
            const code = input.code.trim().toUpperCase();
            const existing = await RepositoryFactory.create("discount").findByCode(code);
            if (existing) {
                throw new ServiceException("Discount code already exists", 409);
            }
            const newDiscount = {
                id: randomUUID(),
                code,
                discount_type: input.discount_type,
                value: input.value,
                start_date: input.start_date ? new Date(input.start_date) : null,
                end_date: input.end_date ? new Date(input.end_date) : null,
                is_active: input.is_active ?? true,
                course_ids: Array.isArray(input.course_ids) ? input.course_ids : [],
                created_at: new Date(),
                updated_at: new Date(),
            };
            // Cast repository to any to allow custom course_ids payload
            const discountRepo = RepositoryFactory.create("discount");
            await discountRepo.create(newDiscount);
            return newDiscount;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to create discount: ${error.message}`, 500);
        }
    }
    async updateDiscount(id, input) {
        try {
            const discount = await RepositoryFactory.create("discount").findById(id);
            if (!discount) {
                throw new ServiceException(`Discount with ID '${id}' not found`, 404);
            }
            const updateData = {};
            if (input.code !== undefined) {
                const code = input.code.trim().toUpperCase();
                if (code !== discount.code) {
                    const existing = await RepositoryFactory.create("discount").findByCode(code);
                    if (existing) {
                        throw new ServiceException("Discount code is already in use", 409);
                    }
                    updateData.code = code;
                }
            }
            if (input.discount_type !== undefined)
                updateData.discount_type = input.discount_type;
            if (input.value !== undefined)
                updateData.value = input.value;
            if (input.start_date !== undefined)
                updateData.start_date = input.start_date
                    ? new Date(input.start_date)
                    : null;
            if (input.end_date !== undefined)
                updateData.end_date = input.end_date ? new Date(input.end_date) : null;
            if (input.is_active !== undefined)
                updateData.is_active = input.is_active;
            if (input.course_ids !== undefined) {
                updateData.course_ids = Array.isArray(input.course_ids)
                    ? input.course_ids
                    : [];
            }
            // Cast repository to any to allow custom course_ids payload in update
            const discountRepo = RepositoryFactory.create("discount");
            const updated = await discountRepo.update(id, updateData);
            if (!updated) {
                throw new ServiceException("Failed to update discount", 500);
            }
            return updated;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to update discount: ${error.message}`, 500);
        }
    }
    async deleteDiscount(id) {
        try {
            const discount = await RepositoryFactory.create("discount").findById(id);
            if (!discount) {
                throw new ServiceException(`Discount with ID '${id}' not found`, 404);
            }
            const deleted = await RepositoryFactory.create("discount").delete(id);
            if (!deleted) {
                throw new ServiceException("Database failed to delete discount", 500);
            }
            return true;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`Failed to delete discount: ${error.message}`, 500);
        }
    }
}
export default DiscountService;
//# sourceMappingURL=discount.service.js.map