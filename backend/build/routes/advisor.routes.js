import { Router } from "express";
import ChatbotController from "../controller/chatbot.controller.js";
const router = Router();
const chatbotController = new ChatbotController();
router.post("/message", (req, res, next) => chatbotController.sendMessage(req, res, next));
export default router;
//# sourceMappingURL=advisor.routes.js.map