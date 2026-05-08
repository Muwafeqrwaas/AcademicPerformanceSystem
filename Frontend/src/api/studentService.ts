import { http } from './http';

export const getAllStudents = async () => {
    const response = await http.get('/api/Students');
    return response.data;
};

export const getStudent = async (id: string) => {
    const response = await http.get(`/api/Students/${id}`);
    return response.data;
};

export const createStudent = async (studentData: any) => {
    const response = await http.post('/api/Students', studentData);
    return response.data;
};

export const updateStudent = async (id: string, studentData: any) => {
    const response = await http.put(`/api/Students/${id}`, studentData);
    return response.data;
};

export const deleteStudent = async (id: string) => {
    const response = await http.delete(`/api/Students/${id}`);
    return response.data;
};

export type AcademicRecord = {
  student: any;
  enrollments: any[];
  grades: any[];
  gpaHistory: { semester: string; year: number; termGpa: number; cumulativeGpa: number }[];
};

export const getAcademicRecord = async (id: string): Promise<AcademicRecord> => {
  const { data } = await http.get<AcademicRecord>(`/api/Students/${id}/academic-record`);
  return data;
};

export const getStudentPerformance = async (id: string) => {
  const { data } = await http.get(`/api/Students/${id}/performance`);
  return data;
};

export const getStudentCompare = async (id: string) => {
  const { data } = await http.get(`/api/Students/${id}/compare`);
  return data;
};
