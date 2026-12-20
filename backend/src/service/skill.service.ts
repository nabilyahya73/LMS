import crypto from "crypto";
import RepositoryFactory from "../repository/RepositoryFactory.js";
import type {
  ISkill,
  ICreateSkill,
  IUpdateSkill,
} from "../repository/interfaces/ISkill.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

export class SkillService {
  async getAllSkills(): Promise<ISkill[]> {
    return await RepositoryFactory.create("skill").findAll();
  }

  async getSkillById(id: string): Promise<ISkill> {
    const skill = await RepositoryFactory.create("skill").findById(id);
    if (!skill) {
      throw new ServiceException("Skill not found", 404);
    }
    return skill;
  }

  async createSkill(data: ICreateSkill): Promise<ISkill> {
    const normalizedName = data.name?.trim();
    if (!normalizedName) {
      throw new ServiceException("Skill name is required", 400);
    }

    const skillRepo = RepositoryFactory.create("skill");
    const existing = await skillRepo.findByName(normalizedName);
    if (existing) {
      throw new ServiceException("Skill with this name already exists", 409);
    }

    const newSkill: ISkill = {
      id: crypto.randomUUID(),
      name: normalizedName,
      created_at: new Date(),
      updated_at: new Date(),
    };

    return await skillRepo.create(newSkill);
  }

  async updateSkill(id: string, data: IUpdateSkill): Promise<ISkill> {
    const skillRepo = RepositoryFactory.create("skill");
    const existingSkill = await skillRepo.findById(id);
    if (!existingSkill) {
      throw new ServiceException("Skill not found", 404);
    }

    const updatePayload: Partial<ISkill> = {};

    if (data.name !== undefined) {
      const normalizedName = data.name.trim();
      if (!normalizedName) {
        throw new ServiceException("Skill name cannot be empty", 400);
      }

      const duplicate = await skillRepo.findByName(normalizedName);
      if (duplicate && duplicate.id !== id) {
        throw new ServiceException("Skill with this name already exists", 409);
      }

      updatePayload.name = normalizedName;
    }

    const updated = await skillRepo.update(id, updatePayload);
    if (!updated) {
      throw new ServiceException("Failed to update skill", 500);
    }

    return updated;
  }

  async deleteSkill(id: string): Promise<boolean> {
    const skillRepo = RepositoryFactory.create("skill");
    const existingSkill = await skillRepo.findById(id);
    if (!existingSkill) {
      throw new ServiceException("Skill not found", 404);
    }

    return await skillRepo.delete(id);
  }
}

export default SkillService;
