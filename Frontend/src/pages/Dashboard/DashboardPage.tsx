import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { getAnalyticsSummary, AnalyticsSummary } from '../../api/analyticsService';

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
}> = ({ title, value, icon }) => (
  <Paper
    elevation={1}
    sx={{
      p: 2.5,
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      borderRadius: 2,
      border: 1,
      borderColor: 'divider',
    }}
  >
    <Box sx={{ color: 'primary.main', fontSize: 40, flexShrink: 0 }}>{icon}</Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography color="text.secondary" variant="body2" noWrap>
        {title}
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        {value}
      </Typography>
    </Box>
  </Paper>
);

const DashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ok = true;
    getAnalyticsSummary()
      .then((d) => {
        if (ok) setData(d);
      })
      .catch(() => {
        if (ok) setData(null);
      })
      .finally(() => {
        if (ok) setLoading(false);
      });
    return () => {
      ok = false;
    };
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 240 }}>
        <CircularProgress />
      </Box>
    );
  }

  const isAr = i18n.language === 'ar';

  return (
    <Box sx={{ width: '100%', maxWidth: '100%' }}>
      <Typography variant="h4" sx={{ mb: 1, fontWeight: 700 }}>
        {t('welcome')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {isAr ? 'نظرة عامة على الأرقام الأساسية' : 'Overview of key metrics'}
      </Typography>

      <Box
        sx={{
          display: 'grid',
          width: '100%',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        <StatCard
          title={isAr ? 'إجمالي الطلاب' : 'Total students'}
          value={data?.totalStudents ?? 0}
          icon={<SchoolIcon fontSize="inherit" />}
        />
        <StatCard
          title={isAr ? 'المواد' : 'Courses'}
          value={data?.totalCourses ?? 0}
          icon={<MenuBookIcon fontSize="inherit" />}
        />
        <StatCard
          title={isAr ? 'متوسط المعدل' : 'Average GPA'}
          value={data != null ? data.averageGpa.toFixed(2) : '—'}
          icon={<TrendingUpIcon fontSize="inherit" />}
        />
        <StatCard
          title={isAr ? 'طلاب بحاجة متابعة' : 'At-risk (assessments)'}
          value={data?.atRiskCount ?? 0}
          icon={<WarningAmberIcon fontSize="inherit" />}
        />
      </Box>
    </Box>
  );
};

export default DashboardPage;
