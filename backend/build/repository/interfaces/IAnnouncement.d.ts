export default interface IAnnouncement {
    id?: string;
    user_id: string;
    course_id?: string | null;
    title: string;
    content: string;
    created_at?: Date;
    updated_at?: Date;
}
export interface ICreateAnnouncementDto {
    title: string;
    content: string;
    course_id?: string | null;
}
//# sourceMappingURL=IAnnouncement.d.ts.map