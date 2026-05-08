import { http } from './http';

export type Teacher = {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  specialization: string;
  email?: string | null;
};

export const getTeachers = async (): Promise<Teacher[]> => {
  const { data } = await http.get<Teacher[]>('/api/Teachers');
  return data;
};

export const createTeacher = async (payload: {
  userId: string;
  firstName: string;
  lastName: string;
  specialization: string;
}): Promise<Teacher> => {
  const { data } = await http.post<Teacher>('/api/Teachers', payload);
  return data;
};

export const updateTeacher = async (
  id: string,
  payload: { userId: string; firstName: string; lastName: string; specialization: string }
): Promise<void> => {
  await http.put(`/api/Teachers/${id}`, payload);
};

export const deleteTeacher = async (id: string): Promise<void> => {
  await http.delete(`/api/Teachers/${id}`);
};
