import UserRepository from "./UserRepository.js";
import CourseRepository from "./CourseRepository.js";
import CategoryRepository from "./CategoryRepository.js";
import RepositoryException from "../utils/exceptions/repositoryException.js";
import { LessonRepository } from "./LessonRepository.js";
import { InstructorRepository } from "./InstructorRepository.js";
import CourseInstructorRepository from "./CourseInstructorRepository.js";
import AnnouncementRepository from "./AnnoucementRepository.js";
import FeedbackRepository from "./FeedbackRepository.js";
import DiscountRepository from "./DiscountRepository.js";
import FinancialAidRepository from "./FinancialAidRepository.js";
import { EnrollmentRepository } from "./EnrollmentRepository.js";
import { LessonProgressRepository } from "./LessonProgressRepository.js";
import EnrollmentRequestRepository from "./EnrollmentRequestRepository.js";
import PackageRepository from "./PackageRepository.js";
import PackageCourseRepository from "./PackageCourseRepository.js";
import SkillRepository from "./SkillRepository.js";
type RepositoryMode =
  | "user"
  | "course"
  | "category"
  | "lesson"
  | "instructor"
  | "courseInstructor"
  | "announcement"
  | "feedback"
  | "discount"
  | "financialAid"
  | "enrollment"
  | "lesson_progress"
  | "enrollmentRequest"
  | "package"
  | "packageCourse"
  | "skill";

class RepositoryFactory {
  static create(mode: "user"): UserRepository;
  static create(mode: "course"): CourseRepository;
  static create(mode: "category"): CategoryRepository;
  static create(mode: "lesson"): LessonRepository;
  static create(mode: "instructor"): InstructorRepository;
  static create(mode: "courseInstructor"): CourseInstructorRepository;
  static create(mode: "announcement"): AnnouncementRepository;
  static create(mode: "feedback"): FeedbackRepository;
  static create(mode: "discount"): DiscountRepository;
  static create(mode: "financialAid"): FinancialAidRepository;
  static create(mode: "enrollment"): EnrollmentRepository;
  static create(mode: "lesson_progress"): LessonProgressRepository;
  static create(mode: "enrollmentRequest"): EnrollmentRequestRepository;
  static create(mode: "package"): PackageRepository;
  static create(mode: "packageCourse"): PackageCourseRepository;
  static create(mode: "skill"): SkillRepository;
  static create(
    mode: RepositoryMode,
  ):
    | UserRepository
    | CourseRepository
    | CategoryRepository
    | LessonRepository
    | InstructorRepository
    | CourseInstructorRepository
    | AnnouncementRepository
    | FeedbackRepository
    | DiscountRepository
    | FinancialAidRepository
    | EnrollmentRepository
    | LessonProgressRepository
    | EnrollmentRequestRepository
    | PackageRepository
    | PackageCourseRepository
    | SkillRepository {
    switch (mode) {
      case "user":
        return new UserRepository();

      case "course":
        return new CourseRepository();

      case "category":
        return new CategoryRepository();

      case "lesson":
        return new LessonRepository();

      case "instructor":
        return new InstructorRepository();

      case "courseInstructor":
        return new CourseInstructorRepository();

      case "announcement":
        return new AnnouncementRepository();

      case "feedback":
        return new FeedbackRepository();

      case "discount":
        return new DiscountRepository();

      case "financialAid":
        return new FinancialAidRepository();

      case "enrollment":
        return new EnrollmentRepository();
      case "lesson_progress":
        return new LessonProgressRepository();
      case "enrollmentRequest":
        return new EnrollmentRequestRepository();
      case "package":
        return new PackageRepository();
      case "packageCourse":
        return new PackageCourseRepository();
      case "skill":
        return new SkillRepository();1
      default:
        throw new RepositoryException(
          `Unsupported repository mode: ${mode}`,
          400,
        );
    }
  }
}

export default RepositoryFactory;
