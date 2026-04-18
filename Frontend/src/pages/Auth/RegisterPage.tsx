import React, { useState } from 'react';
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  TextField, 
  Typography, 
  Container, 
  Alert,
  InputAdornment,
  MenuItem,
  Stack,
} from '@mui/material';
import { 
  Person, 
  Lock, 
  Email, 
  Badge, 
  AssignmentInd 
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { register } from '../../api/authService';

const RegisterPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    role: 2 // Default to Student (0: Admin, 1: Teacher, 2: Student based on Enum order usually, but depends on backend)
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Mapping based on UserRole Enum
  const roles = [
    { value: 0, label: t('admin') },
    { value: 1, label: t('teacher') },
    { value: 2, label: t('student') }
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'role' ? parseInt(value, 10) : value,
    }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = await register(formData);
      if (data.isSuccess) {
        setSuccess(t('User created successfully!'));
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box 
      sx={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        background: 'linear-gradient(135deg, #00695c 0%, #003d33 100%)',
        py: 4
      }}
    >
      <Container maxWidth="sm">
        <Card elevation={10} sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Typography variant="h4" component="h1" gutterBottom color="primary" sx={{ fontWeight: 700 }}>
                {t('app_name')}
              </Typography>
              <Typography variant="body1" color="textSecondary">
                {t('register')}
              </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

            <form onSubmit={handleRegister}>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    name="username"
                    label={t('username')}
                    variant="outlined"
                    value={formData.username}
                    onChange={handleChange}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start"><Person color="primary" /></InputAdornment>,
                      },
                    }}
                  />
                  <TextField
                    fullWidth
                    name="email"
                    label={t('email')}
                    type="email"
                    variant="outlined"
                    value={formData.email}
                    onChange={handleChange}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start"><Email color="primary" /></InputAdornment>,
                      },
                    }}
                  />
                </Stack>
                <TextField
                  fullWidth
                  name="fullName"
                  label={t('full_name')}
                  variant="outlined"
                  value={formData.fullName}
                  onChange={handleChange}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><Badge color="primary" /></InputAdornment>,
                    },
                  }}
                />
                <TextField
                  fullWidth
                  name="password"
                  label={t('password')}
                  type="password"
                  variant="outlined"
                  value={formData.password}
                  onChange={handleChange}
                  helperText={
                    i18n.language === 'ar'
                      ? '٨ أحرف على الأقل، مع رقم وحرف صغير (لا يلزم رمز خاص).'
                      : 'At least 8 characters, with one digit and one lowercase letter.'
                  }
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><Lock color="primary" /></InputAdornment>,
                    },
                  }}
                />
                <TextField
                  select
                  fullWidth
                  name="role"
                  label={t('role')}
                  value={formData.role}
                  onChange={handleChange}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><AssignmentInd color="primary" /></InputAdornment>,
                    },
                  }}
                >
                  {roles.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Button
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                disabled={loading}
                sx={{ mt: 3, mb: 2, py: 1.5 }}
              >
                {loading ? '...' : t('register')}
              </Button>
            </form>

            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Button onClick={() => navigate('/login')} color="primary">
                {i18n.language === 'ar' ? 'لديك حساب بالفعل؟ سجل دخول' : 'Already have an account? Login'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default RegisterPage;
