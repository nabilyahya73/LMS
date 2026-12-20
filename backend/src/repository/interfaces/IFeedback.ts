export default interface IFeedback {
  id: string;
  student_id: string;
  course_id: string;
  rating: number; // 1 to 5
  comment?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ICreateFeedbackDto {
  course_id: string;
  rating: number;
  comment?: string;
}

export interface IUpdateFeedbackDto {
  rating?: number;
  comment?: string;
}
