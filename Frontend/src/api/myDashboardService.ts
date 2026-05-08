import { http } from './http';
import type { Recommendation } from './recommendationService';

export type EnrollmentCard = {
  enrollmentId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  semester: string;
  year: number;
  status: string;
  averagePercentInCourse: number | null;
};

export type CourseCard = {
  courseId: number;
  code: string;
  name: string;
  semester: string;
  year: number;
  enrollmentCount: number;
  classAveragePercent: number | null;
};

export type TeacherStudentRow = {
  studentId: string;
  courseId: number;
  studentName: string;
  studentNumber: string;
  courseCode: string;
  courseName: string;
  semester: string;
  year: number;
  gpa: number;
  enrollmentStatus: string;
};

export type ChartPoint = { name: string; value: number };

export type StudentDashboard = {
  studentId: string;
  displayName: string;
  gpa: number;
  currentTermLabel: string;
  currentEnrollments: EnrollmentCard[];
  pastEnrollments: EnrollmentCard[];
  gradeTrend: ChartPoint[];
  performanceByCourse: ChartPoint[];
  recommendations: Recommendation[];
  strengths: string[];
  weaknesses: string[];
  overallAveragePercent: number;
};

export type TeacherDashboard = {
  teacherId: string;
  displayName: string;
  currentCourses: CourseCard[];
  pastCourses: CourseCard[];
  studentsCurrentTerm: TeacherStudentRow[];
  studentsPastTerms: TeacherStudentRow[];
  averagePercentByCourse: ChartPoint[];
  gradeDistribution: ChartPoint[];
  teachingInsights: string[];
};

export const getMyStudentDashboard = async (): Promise<StudentDashboard> => {
  const { data } = await http.get<StudentDashboard>('/api/MyDashboard/student');
  return data;
};

export const getMyTeacherDashboard = async (): Promise<TeacherDashboard> => {
  const { data } = await http.get<TeacherDashboard>('/api/MyDashboard/teacher');
  return data;
};
