import SkillService from "../service/skill.service.js";
export class SkillController {
    skillService;
    constructor(skillService = new SkillService()) {
        this.skillService = skillService;
    }
    async getAllSkills(req, res, next) {
        try {
            const skills = await this.skillService.getAllSkills();
            res.status(200).json({ success: true, data: skills });
        }
        catch (error) {
            next(error);
        }
    }
    async getSkillById(req, res, next) {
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
        }
        catch (error) {
            next(error);
        }
    }
    async createSkill(req, res, next) {
        try {
            const skill = await this.skillService.createSkill(req.body);
            res.status(201).json({
                success: true,
                message: "Skill created successfully",
                data: skill,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async updateSkill(req, res, next) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== "string") {
                res
                    .status(400)
                    .json({ success: false, message: "Invalid or missing skill ID" });
                return;
            }
            const skill = await this.skillService.updateSkill(id, req.body);
            res.status(200).json({
                success: true,
                message: "Skill updated successfully",
                data: skill,
            });
        }
        catch (error) {
            next(error);
        }
    }
    async deleteSkill(req, res, next) {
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
        }
        catch (error) {
            next(error);
        }
    }
}
export default SkillController;
//# sourceMappingURL=skill.controller.js.map