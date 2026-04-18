import { http } from './http';

export type AnalyticsSummary = {
  totalStudents: number;
  totalCourses: number;
  averageGpa: number;
  gradeCount: number;
  atRiskCount: number;
  gradeDistribution: Record<string, number>;
};

export const getAnalyticsSummary = async (): Promise<AnalyticsSummary> => {
  const { data } = await http.get<AnalyticsSummary>('/api/Analytics/summary');
  return data;
};
