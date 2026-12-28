import type { IInstructorProfile, ICreateInstructorDto, IUpdateInstructorDto } from "../repository/interfaces/IInstructor.js";
export declare class InstructorService {
    private uploadImageToR2;
    private deleteImageFromR2;
    getAllInstructors(): Promise<IInstructorProfile[]>;
    getInstructorById(id: string): Promise<IInstructorProfile>;
    createInstructor(data: ICreateInstructorDto, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<IInstructorProfile>;
    updateInstructor(id: string, data: IUpdateInstructorDto, file?: {
        buffer: Buffer;
        originalname: string;
        mimetype: string;
    }): Promise<IInstructorProfile>;
    deleteInstructor(id: string): Promise<boolean>;
}
export default InstructorService;
//# sourceMappingURL=instructor.service.d.ts.map