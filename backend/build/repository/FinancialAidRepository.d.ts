import type IFinancialAid from "./interfaces/IFinancialAid.js";
import type IRepository from "./interfaces/IRepository.js";
declare class FinancialAidRepository implements IRepository<IFinancialAid> {
    constructor();
    findAll(): Promise<IFinancialAid[]>;
    findById(id: string): Promise<IFinancialAid | null>;
    findByStudentAndCourse(studentId: string, courseId: string): Promise<IFinancialAid | null>;
    create(item: IFinancialAid): Promise<IFinancialAid>;
    update(id: string, item: Partial<IFinancialAid>): Promise<IFinancialAid | null>;
    delete(id: string): Promise<boolean>;
}
export default FinancialAidRepository;
//# sourceMappingURL=FinancialAidRepository.d.ts.map