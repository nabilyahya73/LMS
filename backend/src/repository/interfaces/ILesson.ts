export interface ILesson {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  video_url: string;
  duration_seconds: number | null;
  position: number;
  is_preview: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ICreateLesson {
  course_id: string;
  title: string;
  description?: string | null;
  video_url: string;
  duration_seconds?: number | null;
  position: number;
  is_preview?: boolean;
}

export interface IUpdateLesson {
  course_id?: string;
  title?: string;
  description?: string | null; // 👈 Added | null
  video_url?: string;
  duration_seconds?: number | null; // 👈 Added | null
  position?: number;
  is_preview?: boolean;
}
