import type IAnnouncement from "./interfaces/IAnnouncement.js";
import type IRepository from "./interfaces/IRepository.js";
export declare class AnnouncementRepository implements IRepository<IAnnouncement> {
    findAll(): Promise<IAnnouncement[]>;
    findById(id: string): Promise<IAnnouncement | null>;
    create(item: IAnnouncement): Promise<IAnnouncement>;
    update(id: string, item: Partial<IAnnouncement>): Promise<IAnnouncement | null>;
    delete(id: string): Promise<boolean>;
}
export default AnnouncementRepository;
//# sourceMappingURL=AnnoucementRepository.d.ts.map