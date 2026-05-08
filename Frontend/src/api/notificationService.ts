import { http } from './http';

export type NotificationItem = {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export const getNotifications = async (): Promise<NotificationItem[]> => {
  const { data } = await http.get<NotificationItem[]>('/api/Notifications');
  return data;
};

export const markNotificationRead = async (id: number): Promise<void> => {
  await http.patch(`/api/Notifications/${id}/read`);
};
