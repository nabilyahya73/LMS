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
class RepositoryFactory {
    static create(mode) {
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
                return new SkillRepository();
                1;
            default:
                throw new RepositoryException(`Unsupported repository mode: ${mode}`, 400);
        }
    }
}
export default RepositoryFactory;
//# sourceMappingURL=RepositoryFactory.js.map