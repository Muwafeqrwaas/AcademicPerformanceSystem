import { http } from './http';

export type Course = {
  id: number;
  code: string;
  name: string;
  credits: number;
  departmentId: number;
  departmentName?: string | null;
  teacherId?: string | null;
  teacherName?: string | null;
  semester: string;
};

export const getCourses = async (): Promise<Course[]> => {
  const { data } = await http.get<Course[]>('/api/Courses');
  return data;
};
