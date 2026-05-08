import React, { useEffect, useMemo, useState } from 'react';
import { Box, Paper, Typography, CircularProgress, alpha, Button } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PercentIcon from '@mui/icons-material/Percent';
import GroupsIcon from '@mui/icons-material/Groups';
import AssignmentIcon from '@mui/icons-material/Assignment';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { getDashboardAnalytics, DashboardAnalytics, refreshAnalyticsMetrics } from '../../api/analyticsService';
import { isTeacherOrAdmin } from '../../utils/roles';

const chartColors = ['#00695c', '#00897b', '#26a69a', '#4db6ac', '#80cbc4', '#b2dfdb'];

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: string;
}> = ({ title, value, subtitle, icon, accent = '#00695c' }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.5,
      height: '100%',
      borderRadius: 3,
      border: 1,
      borderColor: 'divider',
      background: (theme) =>
        `linear-gradient(135deg, ${alpha(accent, 0.08)} 0%, ${alpha(theme.palette.background.paper, 1)} 55%)`,
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
      <Box
        sx={{
          color: accent,
          bgcolor: () => alpha(accent, 0.12),
          borderRadius: 2,
          p: 1,
          display: 'flex',
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography color="text.secondary" variant="body2" noWrap>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  </Paper>
);

const ChartCard: React.FC<{ title: string; subtitle?: string; children: React.ReactNode; minH?: number }> = ({
  title,
  subtitle,
  children,
  minH = 320,
}) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.5,
      borderRadius: 3,
      border: 1,
      borderColor: 'divider',
      height: '100%',
      minHeight: minH,
    }}
  >
    <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
      {title}
    </Typography>
    {subtitle && (
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {subtitle}
      </Typography>
    )}
    <Box sx={{ width: '100%', height: minH - 72 }}>{children}</Box>
  </Paper>
);

const DashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isAr = i18n.language === 'ar';

  const load = () => {
    setLoading(true);
    getDashboardAnalytics()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const radarData = useMemo(() => {
    if (!data?.levelPerformance?.length) return [];
    return data.levelPerformance.map((x) => ({
      level: x.name,
      gpa: Number(x.value.toFixed(2)),
    }));
  }, [data]);

  const handleRefreshMetrics = async () => {
    if (!isTeacherOrAdmin()) return;
    setRefreshing(true);
    try {
      await refreshAnalyticsMetrics();
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 360 }}>
        <CircularProgress />
      </Box>
    );
  }

  const s = data?.summary;

  const grid5 = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
  };

  const grid3 = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
  };

  const grid2 = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' },
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
            {t('welcome')}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {isAr ? 'لوحة تحكم تفاعلية — مؤشرات ومخططات الأداء' : 'Interactive dashboard — KPIs & performance charts'}
          </Typography>
        </Box>
        {isTeacherOrAdmin() && (
          <Button
            variant="outlined"
            startIcon={refreshing ? <CircularProgress size={18} /> : <RefreshIcon />}
            onClick={handleRefreshMetrics}
            disabled={refreshing}
          >
            {isAr ? 'تحديث المعدلات والمخاطر' : 'Recalculate GPA & risk'}
          </Button>
        )}
      </Box>

      <Box sx={{ ...grid5, mb: 2 }}>
        <KpiCard title={isAr ? 'الطلاب' : 'Students'} value={s?.totalStudents ?? 0} icon={<SchoolIcon />} />
        <KpiCard
          title={isAr ? 'المواد' : 'Courses'}
          value={s?.totalCourses ?? 0}
          icon={<MenuBookIcon />}
          accent="#2e7d32"
        />
        <KpiCard
          title={isAr ? 'متوسط المعدل' : 'Avg GPA'}
          value={s != null ? s.averageGpa.toFixed(2) : '—'}
          icon={<TrendingUpIcon />}
          accent="#1565c0"
        />
        <KpiCard
          title={isAr ? 'بحاجة متابعة' : 'At-risk'}
          value={s?.atRiskCount ?? 0}
          subtitle={isAr ? 'من تقييم المخاطر' : 'from risk assessments'}
          icon={<WarningAmberIcon />}
          accent="#ef6c00"
        />
        <KpiCard
          title={isAr ? 'نسبة النجاح' : 'Pass rate'}
          value={`${(data?.passRate ?? 0).toFixed(1)}%`}
          subtitle={isAr ? 'درجات ≥ 60%' : 'grades ≥ 60%'}
          icon={<PercentIcon />}
          accent="#6a1b9a"
        />
      </Box>

      <Box sx={{ ...grid3, mb: 2 }}>
        <KpiCard
          title={isAr ? 'التسجيلات' : 'Enrollments'}
          value={data?.totalEnrollments ?? 0}
          icon={<AssignmentIcon />}
          accent="#0277bd"
        />
        <KpiCard
          title={isAr ? 'أعضاء التدريس' : 'Faculty'}
          value={data?.totalTeachers ?? 0}
          icon={<GroupsIcon />}
          accent="#558b2f"
        />
        <KpiCard
          title={isAr ? 'الاختبارات' : 'Exams'}
          value={data?.totalExams ?? 0}
          icon={<MenuBookIcon />}
          accent="#c62828"
        />
      </Box>

      <Box sx={{ ...grid2, mb: 2 }}>
        <ChartCard
          title={isAr ? 'اتجاه متوسط الأداء' : 'Performance trend'}
          subtitle={isAr ? 'متوسط النسبة المئوية حسب شهر التسجيل' : 'Average % by grading month'}
          minH={360}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.gradeTrend ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00695c" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#00695c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#00695c"
                fillOpacity={1}
                fill="url(#colorAvg)"
                name={isAr ? 'متوسط %' : 'Avg %'}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          title={isAr ? 'توزيع فئات الطلاب' : 'Student segments'}
          subtitle={isAr ? 'حسب المعدل التراكمي' : 'by cumulative GPA bands'}
          minH={360}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data?.studentClassification ?? []}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
              >
                {(data?.studentClassification ?? []).map((_, i) => (
                  <Cell key={i} fill={chartColors[i % chartColors.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
          mb: 2,
        }}
      >
        <ChartCard title={isAr ? 'المواد الأكثر تسجيلاً' : 'Top enrollments by course'} minH={340}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={(data?.enrollmentsPerCourse ?? []).slice(0, 8)} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#00897b" radius={[0, 6, 6, 0]} name={isAr ? 'عدد' : 'Count'} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={isAr ? 'توزيع المعدلات' : 'GPA distribution'} minH={340}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.gpaDistribution ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#2e7d32" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      <Box sx={{ ...grid2 }}>
        <ChartCard
          title={isAr ? 'صعوبة الاختبارات (متوسط النتائج)' : 'Exam difficulty (avg score %)'}
          subtitle={isAr ? 'كلما انخفض المتوسط زادت الصعوبة الملموسة' : 'Lower average ⇒ harder exam (heuristic)'}
          minH={360}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={(data?.examDifficulty ?? []).slice(0, 10).map((e) => ({
                name: `${e.examTitle}`.slice(0, 18),
                avg: Math.round(e.averagePercent * 10) / 10,
                n: e.attempts,
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={70} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="avg" fill="#6a1b9a" name={isAr ? 'متوسط %' : 'Avg %'} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          title={isAr ? 'أداء المستويات الدراسية' : 'Performance by level'}
          subtitle={isAr ? 'متوسط المعدل لكل مستوى' : 'mean GPA per study level'}
          minH={360}
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="level" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 4]} tick={{ fontSize: 10 }} />
              <Radar name={isAr ? 'معدل' : 'GPA'} dataKey="gpa" stroke="#00695c" fill="#00695c" fillOpacity={0.35} />
              <Legend />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>
    </Box>
  );
};

export default DashboardPage;
