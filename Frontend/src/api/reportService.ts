import { http } from './http';

const triggerDownload = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

export const downloadStudentsReport = async (): Promise<void> => {
  const { data } = await http.get<Blob>('/api/Reports/students.csv', { responseType: 'blob' });
  triggerDownload(data, 'students-report.csv');
};

export const downloadGradesReport = async (): Promise<void> => {
  const { data } = await http.get<Blob>('/api/Reports/grades.csv', { responseType: 'blob' });
  triggerDownload(data, 'grades-report.csv');
};
