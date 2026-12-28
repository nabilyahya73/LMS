import type { RowDataPacket } from "mysql2/promise";
import type { IEnrollment, ICreateEnrollmentDto } from "../repository/interfaces/IEnrollment.js";
export declare class EnrollmentService {
    getAllEnrollments(): Promise<IEnrollment[]>;
    getEnrollmentsByStudentId(studentId: string): Promise<RowDataPacket[]>;
    getEnrollmentById(id: string): Promise<IEnrollment>;
    createEnrollment(data: ICreateEnrollmentDto): Promise<IEnrollment>;
    deleteEnrollment(id: string): Promise<boolean>;
}
export default EnrollmentService;
//# sourceMappingURL=enrollment.service.d.ts.map