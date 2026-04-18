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
