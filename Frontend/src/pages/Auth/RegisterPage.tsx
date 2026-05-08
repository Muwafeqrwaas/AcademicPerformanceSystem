import React, { useEffect, useState } from 'react';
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
  Stepper,
  Step,
  StepLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { Person, Lock, Email, Badge, AssignmentInd, ExpandMore } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { register } from '../../api/authService';
import type { StudentPerformanceFeatures, StudentPredictionResult } from '../../api/predictionService';
import StudentSocioSurveyForm from './StudentSocioSurveyForm';
import { getDefaultUciSurvey } from './uciSurveyDefaults';

const RegisterPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isAr = i18n.language === 'ar';
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    role: 2,
  });
  const [survey, setSurvey] = useState<StudentPerformanceFeatures>(() => getDefaultUciSurvey());
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationClustering, setRegistrationClustering] = useState<StudentPredictionResult | null>(null);
  const [registrationPredictedG3, setRegistrationPredictedG3] = useState<number | null>(null);

  const roles = [
    { value: 0, label: t('admin') },
    { value: 1, label: t('teacher') },
    { value: 2, label: t('student') },
  ];

  const isStudentRole = formData.role === 2;

  useEffect(() => {
    if (!isStudentRole && activeStep > 0) setActiveStep(0);
  }, [isStudentRole, activeStep]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'role' ? parseInt(value, 10) : value,
    }));
  };

  const buildPayload = () => {
    const { g3: _drop, ...socioAcademicSurvey } = survey;
    return {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      fullName: formData.fullName,
      role: formData.role,
      ...(isStudentRole ? { socioAcademicSurvey } : {}),
    };
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setRegistrationClustering(null);
    setRegistrationPredictedG3(null);

    if (isStudentRole && activeStep === 0) {
      setActiveStep(1);
      return;
    }

    setLoading(true);
    try {
      const data = await register(buildPayload());
      if (data.isSuccess) {
        setSuccess(t('User created successfully!'));
        if (data.clustering) setRegistrationClustering(data.clustering);
        if (data.predictedG3ForClustering != null) setRegistrationPredictedG3(data.predictedG3ForClustering);
        setTimeout(() => navigate('/login'), data.clustering ? 8000 : 2000);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { message?: string } } };
      setError(ax.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const steps = isAr ? ['الحساب', 'الاستبيان'] : ['Account', 'Survey'];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #00695c 0%, #003d33 100%)',
        py: 4,
      }}
    >
      <Container maxWidth={isStudentRole && activeStep === 1 ? 'md' : 'sm'}>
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

            {isStudentRole && (
              <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            )}

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {success}
                {registrationPredictedG3 != null && isStudentRole && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {isAr ? 'G3 المُقدَّر للتجميع: ' : 'Estimated G3 used for clustering: '}
                    <strong>{registrationPredictedG3.toFixed(2)}</strong>
                  </Typography>
                )}
              </Alert>
            )}
            {registrationClustering && isStudentRole && (
              <Accordion variant="outlined" sx={{ mb: 2 }}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography fontWeight={600}>
                    {isAr ? 'نتيجة التجميع مباشرة بعد التسجيل (مسار 11 خطوة)' : 'Segmentation from registration (11-step pipeline)'}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>{registrationClustering.clusterLabel}</strong> — {isAr ? 'ثقة' : 'confidence'}{' '}
                    {(registrationClustering.confidence * 100).toFixed(1)}% — {registrationClustering.source}
                  </Typography>
                  <Typography variant="subtitle2">{isAr ? 'توصيات' : 'Recommendations'}</Typography>
                  <ul style={{ marginTop: 4 }}>
                    {registrationClustering.recommendations.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </AccordionDetails>
              </Accordion>
            )}

            <form onSubmit={handleRegister}>
              {(!isStudentRole || activeStep === 0) && (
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
                          startAdornment: (
                            <InputAdornment position="start">
                              <Person color="primary" />
                            </InputAdornment>
                          ),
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
                          startAdornment: (
                            <InputAdornment position="start">
                              <Email color="primary" />
                            </InputAdornment>
                          ),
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
                        startAdornment: (
                          <InputAdornment position="start">
                            <Badge color="primary" />
                          </InputAdornment>
                        ),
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
                      isAr
                        ? '٨ أحرف على الأقل، مع رقم وحرف صغير (لا يلزم رمز خاص).'
                        : 'At least 8 characters, with one digit and one lowercase letter.'
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Lock color="primary" />
                          </InputAdornment>
                        ),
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
                        startAdornment: (
                          <InputAdornment position="start">
                            <AssignmentInd color="primary" />
                          </InputAdornment>
                        ),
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
              )}

              {isStudentRole && activeStep === 1 && <StudentSocioSurveyForm value={survey} onChange={setSurvey} isAr={isAr} />}

              <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                {isStudentRole && activeStep === 1 && (
                  <Button type="button" variant="outlined" fullWidth onClick={() => setActiveStep(0)} disabled={loading}>
                    {isAr ? 'رجوع' : 'Back'}
                  </Button>
                )}
                <Button fullWidth size="large" type="submit" variant="contained" disabled={loading} sx={{ py: 1.5 }}>
                  {loading
                    ? '...'
                    : isStudentRole && activeStep === 0
                      ? isAr
                        ? 'التالي — الاستبيان'
                        : 'Next — survey'
                      : t('register')}
                </Button>
              </Stack>
            </form>

            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Button onClick={() => navigate('/login')} color="primary">
                {isAr ? 'لديك حساب بالفعل؟ سجل دخول' : 'Already have an account? Login'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default RegisterPage;
