import type IFinancialAid from "../repository/interfaces/IFinancialAid";
import type { ICreateFinancialAidDto, FinancialAidStatus } from "../repository/interfaces/IFinancialAid";
declare class FinancialAidService {
    getAllRequests(): Promise<IFinancialAid[]>;
    getRequestById(id: string): Promise<IFinancialAid>;
    createRequest(studentId: string, input: ICreateFinancialAidDto): Promise<IFinancialAid>;
    reviewRequest(id: string, adminId: string, status: FinancialAidStatus): Promise<IFinancialAid>;
    deleteRequest(id: string, userId: string, userRole: string): Promise<boolean>;
}
export default FinancialAidService;
//# sourceMappingURL=financialAid.service.d.ts.map