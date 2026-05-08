import { http } from './http';

export type Department = { id: number; name: string; code: string };

export const getDepartments = async (): Promise<Department[]> => {
  const { data } = await http.get<Department[]>('/api/Departments');
  return data;
};
