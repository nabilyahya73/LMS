import type { Request, Response, NextFunction } from "express";
import SkillService from "../service/skill.service.js";
import type {
  ICreateSkill,
  IUpdateSkill,
} from "../repository/interfaces/ISkill.js";

export class SkillController {
  private skillService: SkillService;

  constructor(skillService: SkillService = new SkillService()) {
    this.skillService = skillService;
  }

  async getAllSkills(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const skills = await this.skillService.getAllSkills();
      res.status(200).json({ success: true, data: skills });
    } catch (error) {
      next(error);
    }
  }

  async getSkillById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing skill ID" });
        return;
      }

      const skill = await this.skillService.getSkillById(id);
      res.status(200).json({ success: true, data: skill });
    } catch (error) {
      next(error);
    }
  }

  async createSkill(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const skill = await this.skillService.createSkill(
        req.body as ICreateSkill,
      );
      res.status(201).json({
        success: true,
        message: "Skill created successfully",
        data: skill,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateSkill(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing skill ID" });
        return;
      }

      const skill = await this.skillService.updateSkill(
        id,
        req.body as IUpdateSkill,
      );
      res.status(200).json({
        success: true,
        message: "Skill updated successfully",
        data: skill,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteSkill(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res
          .status(400)
          .json({ success: false, message: "Invalid or missing skill ID" });
        return;
      }

      await this.skillService.deleteSkill(id);
      res.status(200).json({
        success: true,
        message: "Skill deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default SkillController;
