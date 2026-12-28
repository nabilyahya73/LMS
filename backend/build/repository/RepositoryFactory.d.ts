import UserRepository from "./UserRepository.js";
import CourseRepository from "./CourseRepository.js";
import CategoryRepository from "./CategoryRepository.js";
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
declare class RepositoryFactory {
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
}
export default RepositoryFactory;
//# sourceMappingURL=RepositoryFactory.d.ts.map