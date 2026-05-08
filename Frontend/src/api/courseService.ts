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
  year: number;
};

export const getCourses = async (): Promise<Course[]> => {
  const { data } = await http.get<Course[]>('/api/Courses');
  return data;
};

export type CreateCoursePayload = {
  code: string;
  name: string;
  credits: number;
  departmentId: number;
  teacherId?: string | null;
  semester: string;
  year: number;
};

export const createCourse = async (payload: CreateCoursePayload): Promise<Course> => {
  const { data } = await http.post<Course>('/api/Courses', payload);
  return data;
};

export const updateCourse = async (id: number, payload: CreateCoursePayload): Promise<void> => {
  await http.put(`/api/Courses/${id}`, payload);
};

export const deleteCourse = async (id: number): Promise<void> => {
  await http.delete(`/api/Courses/${id}`);
};
