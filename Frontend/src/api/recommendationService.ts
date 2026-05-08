import { http } from './http';

export type Recommendation = {
  id: number;
  studentId: string;
  content: string;
  type: string;
  createdAt: string;
  isRead: boolean;
};

export const getRecommendationsForStudent = async (studentId: string): Promise<Recommendation[]> => {
  const { data } = await http.get<Recommendation[]>(`/api/Recommendations/student/${studentId}`);
  return data;
};

export const generateRecommendations = async (studentId: string): Promise<Recommendation[]> => {
  const { data } = await http.post<Recommendation[]>(`/api/Recommendations/generate/${studentId}`);
  return data;
};

export const regenerateMyRecommendations = async (): Promise<Recommendation[]> => {
  const { data } = await http.post<Recommendation[]>(`/api/Recommendations/my/regenerate`);
  return data;
};
