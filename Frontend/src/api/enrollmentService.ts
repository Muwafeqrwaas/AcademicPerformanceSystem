import { http } from './http';

export type Enrollment = {
  id: number;
  studentId: string;
  studentName?: string | null;
  courseId: number;
  courseCode?: string | null;
  courseName?: string | null;
  semester: string;
  year: number;
  status: string;
};

export const getEnrollments = async (): Promise<Enrollment[]> => {
  const { data } = await http.get<Enrollment[]>('/api/Enrollments');
  return data;
};

export const createEnrollment = async (payload: {
  studentId: string;
  courseId: number;
  semester: string;
  year: number;
  status?: string;
}): Promise<Enrollment> => {
  const { data } = await http.post<Enrollment>('/api/Enrollments', payload);
  return data;
};

export const deleteEnrollment = async (id: number): Promise<void> => {
  await http.delete(`/api/Enrollments/${id}`);
};
