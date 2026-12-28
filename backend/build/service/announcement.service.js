import RepositoryFactory from "../repository/RepositoryFactory.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
import { pool } from "../config/db.js";
import { sendEmailToStudents } from "../config/mailer.js";
export class AnnouncementService {
    repository = RepositoryFactory.create("announcement");
    async getAllAnnouncements() {
        try {
            return await this.repository.findAll();
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`[AnnouncementService.getAllAnnouncements] ${error.message}`, 500);
        }
    }
    async createAnnouncement(userId, data) {
        try {
            if (!data.title || !data.content) {
                throw new ServiceException("Title and content are required for announcements.", 400);
            }
            // 1. Create announcement in database
            const newAnnouncement = await this.repository.create({
                user_id: userId,
                title: data.title,
                content: data.content,
            });
            const [students] = await pool.execute("SELECT email FROM users WHERE role = 'STUDENT' AND is_active = 1");
            const studentEmails = students.map((s) => s.email);
            // 3. Dispatch SMTP email broadcast asynchronously
            if (studentEmails.length > 0) {
                sendEmailToStudents(studentEmails, data.title, data.content);
            }
            return newAnnouncement;
        }
        catch (error) {
            if (error instanceof ServiceException)
                throw error;
            throw new ServiceException(`[AnnouncementService.createAnnouncement] ${error.message}`, 500);
        }
    }
}
export default AnnouncementService;
//# sourceMappingURL=announcement.service.js.map