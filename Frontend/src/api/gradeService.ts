import { http } from './http';

export type GradeRow = {
  id: number;
  studentId: string;
  studentName?: string | null;
  courseId: number;
  courseCode?: string | null;
  courseName?: string | null;
  examId?: number | null;
  examTitle?: string | null;
  score: number;
  maxScore: number;
  gradedAt: string;
  gradedBy?: string | null;
  percentage: number;
};

export const getGrades = async (): Promise<GradeRow[]> => {
  const { data } = await http.get<GradeRow[]>('/api/Grades');
  return data;
};

export const createGrade = async (payload: {
  studentId: string;
  courseId: number;
  examId?: number | null;
  score: number;
  maxScore: number;
}): Promise<GradeRow> => {
  const { data } = await http.post<GradeRow>('/api/Grades', payload);
  return data;
};

export const updateGrade = async (
  id: number,
  payload: { score: number; maxScore: number }
): Promise<void> => {
  await http.put(`/api/Grades/${id}`, payload);
};

export const deleteGrade = async (id: number): Promise<void> => {
  await http.delete(`/api/Grades/${id}`);
};
