import ChatbotService from "../service/chatbot.service.js";
export class ChatbotController {
    chatbotService = new ChatbotService();
    async sendMessage(req, res, next) {
        try {
            const body = (req.body ?? {});
            if (!Array.isArray(body.messages) || body.messages.length === 0) {
                res.status(400).json({
                    success: false,
                    message: "'messages' must be a non-empty array.",
                });
                return;
            }
            const cleanedMessages = [];
            for (const rawMsg of body.messages) {
                if (!rawMsg || typeof rawMsg !== "object")
                    continue;
                const msg = rawMsg;
                if ((msg.role === "user" || msg.role === "assistant") &&
                    typeof msg.content === "string" &&
                    msg.content.trim().length > 0) {
                    cleanedMessages.push({
                        role: msg.role,
                        content: msg.content.trim(),
                    });
                }
            }
            const recentMessages = cleanedMessages.slice(-24);
            if (recentMessages.length === 0) {
                res.status(400).json({
                    success: false,
                    message: "No valid chat messages found.",
                });
                return;
            }
            let studentInfo;
            if (body.studentInfo && typeof body.studentInfo === "object") {
                const rawInfo = body.studentInfo;
                const parsedInfo = {};
                if (typeof rawInfo.name === "string" && rawInfo.name.trim()) {
                    parsedInfo.name = rawInfo.name.trim();
                }
                if (typeof rawInfo.studyLevel === "string" &&
                    rawInfo.studyLevel.trim()) {
                    parsedInfo.studyLevel = rawInfo.studyLevel.trim();
                }
                if (typeof rawInfo.major === "string" && rawInfo.major.trim()) {
                    parsedInfo.major = rawInfo.major.trim();
                }
                if (typeof rawInfo.wantToLearn === "string" &&
                    rawInfo.wantToLearn.trim()) {
                    parsedInfo.wantToLearn = rawInfo.wantToLearn.trim();
                }
                studentInfo = parsedInfo;
            }
            const data = await this.chatbotService.reply(recentMessages, studentInfo);
            res.status(200).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    }
}
export default ChatbotController;
//# sourceMappingURL=chatbot.controller.js.map