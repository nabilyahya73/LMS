export interface ICategory {
  id: string;
  name: string;
  description: string | null;
  image_url: string;
  course_count?: number; // Added to support aggregated course counts from LEFT JOIN
  created_at: Date;
  updated_at: Date;
}

export interface ICreateCategory {
  name: string;
  description?: string | null;
  image_url: string;
}

export interface IUpdateCategory {
  name?: string;
  description?: string | null;
  image_url?: string;
}
