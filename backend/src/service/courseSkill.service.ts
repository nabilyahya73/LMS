import RepositoryFactory from "../repository/RepositoryFactory.js";
import CourseSkillRepository from "../repository/CourseSkillRepository.js";
import type {
  ICourseSkill,
  ICreateCourseSkill,
  IUpdateCourseSkill,
} from "../repository/interfaces/ICourseSkill.js";
import ServiceException from "../utils/exceptions/repositoryException.js";

export class CourseSkillService {
  private courseSkillRepo: CourseSkillRepository;

  constructor(
    courseSkillRepo: CourseSkillRepository = new CourseSkillRepository(),
  ) {
    this.courseSkillRepo = courseSkillRepo;
  }

  async getAllCourseSkills(): Promise<ICourseSkill[]> {
    return await this.courseSkillRepo.findAll();
  }

  async getSkillsByCourseId(courseId: string): Promise<ICourseSkill[]> {
    const course = await RepositoryFactory.create("course").findById(courseId);
    if (!course) {
      throw new ServiceException("Course not found", 404);
    }
    return await this.courseSkillRepo.findByCourseId(courseId);
  }

  async addSkillToCourse(data: ICreateCourseSkill): Promise<ICourseSkill> {
    const courseId = data.course_id?.trim();
    const skillId = data.skill_id?.trim();

    if (!courseId || !skillId) {
      throw new ServiceException(
        "Both course_id and skill_id are required",
        400,
      );
    }

    const [course, skill] = await Promise.all([
      RepositoryFactory.create("course").findById(courseId),
      RepositoryFactory.create("skill").findById(skillId),
    ]);

    if (!course) {
      throw new ServiceException("Course not found", 404);
    }
    if (!skill) {
      throw new ServiceException("Skill not found", 404);
    }

    const existing = await this.courseSkillRepo.findByCourseAndSkill(
      courseId,
      skillId,
    );
    if (existing) {
      throw new ServiceException(
        "This skill is already assigned to the course",
        409,
      );
    }

    const position =
      data.position !== undefined
        ? Math.max(1, Number(data.position))
        : await this.courseSkillRepo.getNextPosition(courseId);

    return await this.courseSkillRepo.create({
      course_id: courseId,
      skill_id: skillId,
      position,
      created_at: new Date(),
    });
  }

  async updateCourseSkillPosition(
    courseId: string,
    skillId: string,
    data: IUpdateCourseSkill,
  ): Promise<ICourseSkill> {
    const existing = await this.courseSkillRepo.findByCourseAndSkill(
      courseId,
      skillId,
    );
    if (!existing) {
      throw new ServiceException("Course skill assignment not found", 404);
    }

    if (data.position === undefined || Number.isNaN(Number(data.position))) {
      throw new ServiceException("Valid position is required", 400);
    }

    const updated = await this.courseSkillRepo.update(courseId, {
      skill_id: skillId,
      position: Math.max(1, Number(data.position)),
    });

    if (!updated) {
      throw new ServiceException("Failed to update course skill position", 500);
    }

    return updated;
  }

  async removeSkillFromCourse(
    courseId: string,
    skillId: string,
  ): Promise<boolean> {
    const existing = await this.courseSkillRepo.findByCourseAndSkill(
      courseId,
      skillId,
    );
    if (!existing) {
      throw new ServiceException("Course skill assignment not found", 404);
    }

    return await this.courseSkillRepo.deleteByCourseAndSkill(courseId, skillId);
  }
}

export default CourseSkillService;
