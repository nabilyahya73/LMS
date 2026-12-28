import type { IInstructorProfile } from "./interfaces/IInstructor.js";
import IRepository from "./interfaces/IRepository.js";
export declare class InstructorRepository implements IRepository<IInstructorProfile> {
    findAll(): Promise<IInstructorProfile[]>;
    findById(id: string): Promise<IInstructorProfile | null>;
    create(item: any): Promise<IInstructorProfile>;
    update(id: string, item: any): Promise<IInstructorProfile | null>;
    delete(id: string): Promise<boolean>;
}
export default InstructorRepository;
//# sourceMappingURL=InstructorRepository.d.ts.map