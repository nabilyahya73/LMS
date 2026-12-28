import { Router } from "express";
import SkillController from "../controller/skill.controller.js";
const router = Router();
const skillController = new SkillController();
router.get("/", (req, res, next) => skillController.getAllSkills(req, res, next));
router.get("/:id", (req, res, next) => skillController.getSkillById(req, res, next));
router.post("/", (req, res, next) => skillController.createSkill(req, res, next));
router.patch("/:id", (req, res, next) => skillController.updateSkill(req, res, next));
router.put("/:id", (req, res, next) => skillController.updateSkill(req, res, next));
router.delete("/:id", (req, res, next) => skillController.deleteSkill(req, res, next));
export default router;
//# sourceMappingURL=skill.routes.js.map