import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, TextField, Button, CircularProgress, Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { getProfile, updateProfile, Profile } from '../../api/profileService';

const ProfilePage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [p, setP] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({ fullName: '', phoneNumber: '', profilePictureUrl: '' });

  useEffect(() => {
    getProfile()
      .then((x) => {
        setP(x);
        setForm({
          fullName: x.fullName ?? '',
          phoneNumber: x.phoneNumber ?? '',
          profilePictureUrl: x.profilePictureUrl ?? '',
        });
      })
      .catch(() => setP(null))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaved(false);
    await updateProfile({
      fullName: form.fullName,
      phoneNumber: form.phoneNumber,
      profilePictureUrl: form.profilePictureUrl || null,
    });
    setSaved(true);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 560 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
        {isAr ? 'الملف الشخصي' : 'Profile'}
      </Typography>
      {saved && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {isAr ? 'تم الحفظ' : 'Saved'}
        </Alert>
      )}
      <Paper sx={{ p: 3, borderRadius: 2 }}>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {p?.email} · {p?.role}
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label={isAr ? 'الاسم الكامل' : 'Full name'}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            fullWidth
          />
          <TextField
            label={isAr ? 'الهاتف' : 'Phone'}
            value={form.phoneNumber}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
            fullWidth
          />
          <TextField
            label={isAr ? 'رابط الصورة' : 'Profile picture URL'}
            value={form.profilePictureUrl}
            onChange={(e) => setForm({ ...form, profilePictureUrl: e.target.value })}
            fullWidth
          />
          <Button variant="contained" onClick={save}>
            {isAr ? 'حفظ' : 'Save'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default ProfilePage;
