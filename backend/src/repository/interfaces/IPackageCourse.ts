export default interface IPackageCourse {
  id: string; // Composite key identifier `${package_id}:${course_id}` to satisfy IRepository<T>
  package_id: string;
  course_id: string;
  position: number;
  added_at: Date;
}

export interface IAssignPackageCourseDto {
  package_id: string;
  course_id: string;
  position?: number;
}
