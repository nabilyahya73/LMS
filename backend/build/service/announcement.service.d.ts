import type { ICreateAnnouncementDto } from "../repository/interfaces/IAnnouncement.js";
export declare class AnnouncementService {
    private repository;
    getAllAnnouncements(): Promise<import("../repository/interfaces/IAnnouncement.js").default[]>;
    createAnnouncement(userId: string, data: ICreateAnnouncementDto): Promise<import("../repository/interfaces/IAnnouncement.js").default>;
}
export default AnnouncementService;
//# sourceMappingURL=announcement.service.d.ts.map