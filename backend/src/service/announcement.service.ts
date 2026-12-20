import RepositoryFactory from "../repository/RepositoryFactory.js";
import type { ICreateAnnouncementDto } from "../repository/interfaces/IAnnouncement.js";
import ServiceException from "../utils/exceptions/repositoryException.js";
import { pool } from "../config/db.js";
import { sendEmailToStudents } from "../config/mailer.js";
import type { RowDataPacket } from "mysql2";

export class AnnouncementService {
  private repository = RepositoryFactory.create("announcement");

  async getAllAnnouncements() {
    try {
      return await this.repository.findAll();
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[AnnouncementService.getAllAnnouncements] ${error.message}`,
        500,
      );
    }
  }

  async createAnnouncement(userId: string, data: ICreateAnnouncementDto) {
    try {
      if (!data.title || !data.content) {
        throw new ServiceException(
          "Title and content are required for announcements.",
          400,
        );
      }

      // 1. Create announcement in database
      const newAnnouncement = await this.repository.create({
        user_id: userId,
        title: data.title,
        content: data.content,
      });

      // 2. Fetch all active student emails from `users` table
      interface UserEmailRow extends RowDataPacket {
        email: string;
      }
      const [students] = await pool.execute<UserEmailRow[]>(
        "SELECT email FROM users WHERE role = 'STUDENT' AND is_active = 1",
      );

      const studentEmails = students.map((s) => s.email);

      // 3. Dispatch SMTP email broadcast asynchronously
      if (studentEmails.length > 0) {
        sendEmailToStudents(studentEmails, data.title, data.content);
      }

      return newAnnouncement;
    } catch (error: any) {
      if (error instanceof ServiceException) throw error;
      throw new ServiceException(
        `[AnnouncementService.createAnnouncement] ${error.message}`,
        500,
      );
    }
  }
}

export default AnnouncementService;
