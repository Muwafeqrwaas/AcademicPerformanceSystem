import { getCurrentUser } from '../api/authService';

export type AppRole = 'Admin' | 'Teacher' | 'Student' | string;

export const getRole = (): AppRole | undefined => getCurrentUser()?.role;

export const isAdmin = () => getRole() === 'Admin';
export const isTeacher = () => getRole() === 'Teacher';
export const isStudent = () => getRole() === 'Student';
export const isTeacherOrAdmin = () => {
  const r = getRole();
  return r === 'Admin' || r === 'Teacher';
};
