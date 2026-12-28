export interface ChatbotMessage {
    role: "user" | "assistant";
    content: string;
}
export interface StudentProfileInput {
    name?: string;
    studyLevel?: string;
    major?: string;
    wantToLearn?: string;
}
export interface CourseDiscountInfo {
    course_id: string;
    course_title: string;
    original_price: string;
    discounted_price: string;
    discount_label: string;
    savings: string;
    code: string | null;
}
export declare class ChatbotService {
    private selectDiscounts;
    private selectJoinTableDiscounts;
    private selectSkillsByCourseId;
    private buildCourseContext;
    private buildPackageContext;
    private buildSystemPrompt;
    reply(messages: ChatbotMessage[], studentInfo?: StudentProfileInput): Promise<{
        reply: string;
        model: string;
        discounts: CourseDiscountInfo[];
    }>;
}
export default ChatbotService;
//# sourceMappingURL=chatbot.service.d.ts.map