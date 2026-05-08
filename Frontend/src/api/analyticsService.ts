import { http } from './http';

export type AnalyticsSummary = {
  totalStudents: number;
  totalCourses: number;
  averageGpa: number;
  gradeCount: number;
  atRiskCount: number;
  gradeDistribution: Record<string, number>;
};

export type ChartPoint = { name: string; value: number };

export type ExamDifficultyItem = {
  examTitle: string;
  courseName: string;
  averagePercent: number;
  attempts: number;
};

export type DashboardAnalytics = {
  summary: AnalyticsSummary;
  gradeTrend: ChartPoint[];
  enrollmentsPerCourse: ChartPoint[];
  gpaDistribution: ChartPoint[];
  studentClassification: ChartPoint[];
  examDifficulty: ExamDifficultyItem[];
  levelPerformance: ChartPoint[];
  passRate: number;
  totalEnrollments: number;
  totalTeachers: number;
  totalExams: number;
};

export const getAnalyticsSummary = async (): Promise<AnalyticsSummary> => {
  const { data } = await http.get<AnalyticsSummary>('/api/Analytics/summary');
  return data;
};

export const getDashboardAnalytics = async (): Promise<DashboardAnalytics> => {
  const { data } = await http.get<DashboardAnalytics>('/api/Analytics/dashboard');
  return data;
};

export const refreshAnalyticsMetrics = async (): Promise<void> => {
  await http.post('/api/Analytics/refresh-metrics');
};
