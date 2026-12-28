import type IFeedback from "../repository/interfaces/IFeedback.js";
import type { ICreateFeedbackDto, IUpdateFeedbackDto } from "../repository/interfaces/IFeedback.js";
declare class FeedbackService {
    getAllFeedback(): Promise<IFeedback[]>;
    getFeedbackById(id: string): Promise<IFeedback>;
    createFeedback(studentId: string, input: ICreateFeedbackDto): Promise<IFeedback>;
    updateFeedback(id: string, studentId: string, userRole: string, input: IUpdateFeedbackDto): Promise<IFeedback>;
    deleteFeedback(id: string, studentId: string, userRole: string): Promise<boolean>;
}
export default FeedbackService;
//# sourceMappingURL=feedback.service.d.ts.map