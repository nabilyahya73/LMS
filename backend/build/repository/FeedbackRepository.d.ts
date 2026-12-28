import type IFeedback from "./interfaces/IFeedback.js";
import type IRepository from "./interfaces/IRepository.js";
declare class FeedbackRepository implements IRepository<IFeedback> {
    constructor();
    findAll(): Promise<IFeedback[]>;
    findById(id: string): Promise<IFeedback | null>;
    findByStudentAndCourse(studentId: string, courseId: string): Promise<IFeedback | null>;
    create(item: IFeedback): Promise<IFeedback>;
    update(id: string, item: Partial<IFeedback>): Promise<IFeedback | null>;
    delete(id: string): Promise<boolean>;
}
export default FeedbackRepository;
//# sourceMappingURL=FeedbackRepository.d.ts.map