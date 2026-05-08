import { http } from './http';

export type Profile = {
  id: string;
  userName?: string | null;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  profilePictureUrl?: string | null;
  role: string;
};

export const getProfile = async (): Promise<Profile> => {
  const { data } = await http.get<Profile>('/api/Profile/me');
  return data;
};

export const updateProfile = async (payload: {
  fullName?: string;
  phoneNumber?: string;
  profilePictureUrl?: string | null;
}): Promise<void> => {
  await http.put('/api/Profile/me', payload);
};
