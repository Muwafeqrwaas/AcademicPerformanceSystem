import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  CircularProgress,
  alpha,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Chip,
  Stack,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PercentIcon from '@mui/icons-material/Percent';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RefreshIcon from '@mui/icons-material/Refresh';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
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
} from 'recharts';
import DashboardPage from './DashboardPage';
import { isAdmin, isStudent, isTeacher } from '../../utils/roles';
import {
  getMyStudentDashboard,
  getMyTeacherDashboard,
  type StudentDashboard,
  type TeacherDashboard,
} from '../../api/myDashboardService';
import { regenerateMyRecommendations } from '../../api/recommendationService';

const chartAccent = '#00695c';

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: string;
}> = ({ title, value, subtitle, icon, accent = chartAccent }) => (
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

const StudentRoleDashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [data, setData] = useState<StudentDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [recBusy, setRecBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setErr('');
    getMyStudentDashboard()
      .then(setData)
      .catch((e) => {
        const msg =
          e?.response?.status === 404
            ? isAr
              ? 'لا يوجد ملف طالب مرتبط بهذا الحساب.'
              : 'No student profile linked to this account.'
            : isAr
              ? 'تعذر تحميل لوحة الطالب.'
              : 'Could not load student dashboard.';
        setErr(msg);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [isAr]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRegenerateRecs = async () => {
    setRecBusy(true);
    try {
      await regenerateMyRecommendations();
      await getMyStudentDashboard().then(setData);
    } catch {
      setErr(isAr ? 'تعذر تجديد التوصيات.' : 'Could not refresh recommendations.');
    } finally {
      setRecBusy(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 360 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (err || !data) {
    return <Alert severity="error">{err || (isAr ? 'لا توجد بيانات' : 'No data')}</Alert>;
  }

  const grid5 = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
  };
  const grid2 = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' },
  };

  const enrollTable = (rows: typeof data.currentEnrollments, emptyMsg: string) => (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
            <TableCell>{isAr ? 'الفصل' : 'Term'}</TableCell>
            <TableCell align="right">{isAr ? 'متوسطي %' : 'My avg %'}</TableCell>
            <TableCell>{isAr ? 'الحالة' : 'Status'}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <Typography variant="body2" color="text.secondary">
                  {emptyMsg}
                </Typography>
              </TableCell>
            </TableRow>
          )}
          {rows.map((r) => (
            <TableRow key={r.enrollmentId}>
              <TableCell>
                {r.courseCode} — {r.courseName}
              </TableCell>
              <TableCell>
                {r.semester} {r.year}
              </TableCell>
              <TableCell align="right">
                {r.averagePercentInCourse != null ? `${r.averagePercentInCourse.toFixed(1)}%` : '—'}
              </TableCell>
              <TableCell>{r.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          {isAr ? `مرحباً، ${data.displayName}` : `Hello, ${data.displayName}`}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {isAr
            ? `لوحتك الشخصية — ${data.currentTermLabel}`
            : `Your personal overview — ${data.currentTermLabel}`}
        </Typography>
      </Box>

      <Box sx={{ ...grid5, mb: 2 }}>
        <KpiCard
          title={isAr ? 'المعدل التراكمي' : 'GPA'}
          value={data.gpa.toFixed(2)}
          icon={<SchoolIcon />}
        />
        <KpiCard
          title={isAr ? 'متوسط الأداء' : 'Overall avg'}
          value={`${data.overallAveragePercent.toFixed(1)}%`}
          subtitle={isAr ? 'من جميع الدرجات المسجلة' : 'from recorded grades'}
          icon={<PercentIcon />}
          accent="#1565c0"
        />
        <KpiCard
          title={isAr ? 'مواد الفصل الحالي' : 'Current courses'}
          value={data.currentEnrollments.length}
          icon={<MenuBookIcon />}
          accent="#2e7d32"
        />
      </Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'مواد الفصل الحالي' : 'Current term enrollments'}
      </Typography>
      <Box sx={{ mb: 3 }}>{enrollTable(data.currentEnrollments, isAr ? 'لا توجد مواد مسجلة' : 'No current enrollments')}</Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'فصول سابقة' : 'Past terms'}
      </Typography>
      <Box sx={{ mb: 3 }}>{enrollTable(data.pastEnrollments, isAr ? 'لا توجد سجلات سابقة' : 'No past enrollments')}</Box>

      <Box sx={{ ...grid2, mb: 2 }}>
        <ChartCard
          title={isAr ? 'اتجاه أدائي' : 'My performance trend'}
          subtitle={isAr ? 'متوسط النسبة حسب شهر التصحيح' : 'Average % by grading month'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.gradeTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="stuTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartAccent} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={chartAccent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke={chartAccent} fill="url(#stuTrend)" name={isAr ? '%' : '%'} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          title={isAr ? 'أدائي حسب المادة' : 'Performance by course'}
          subtitle={isAr ? 'متوسط النسبة لكل مادة' : 'Average % per course'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.performanceByCourse} layout="vertical" margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill={chartAccent} name={isAr ? '%' : '%'} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
          {isAr ? 'نقاط القوة والضعف' : 'Strengths & focus areas'}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1 }}>
          {data.strengths.map((s) => (
            <Chip key={s} label={s} color="success" size="small" variant="outlined" />
          ))}
          {data.weaknesses.map((w) => (
            <Chip key={w} label={w} color="warning" size="small" variant="outlined" />
          ))}
          {data.strengths.length === 0 && data.weaknesses.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              {isAr ? 'أضف درجات ليظهر التحليل.' : 'Add grades to see course-level insights.'}
            </Typography>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoAwesomeIcon color="primary" />
            {isAr ? 'توصيات لك' : 'Recommendations for you'}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={recBusy ? <CircularProgress size={16} /> : <RefreshIcon />}
            onClick={handleRegenerateRecs}
            disabled={recBusy}
          >
            {isAr ? 'تجديد التوصيات' : 'Refresh recommendations'}
          </Button>
        </Box>
        {data.recommendations.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {isAr ? 'لا توجد توصيات بعد. جرّب «تجديد التوصيات».' : 'No recommendations yet. Try refresh.'}
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {data.recommendations.map((r) => (
              <Box key={r.id} sx={{ borderLeft: 3, borderColor: 'primary.main', pl: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {r.type} · {new Date(r.createdAt).toLocaleString()}
                </Typography>
                <Typography variant="body2">{r.content}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>
    </Box>
  );
};

const TeacherRoleDashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [data, setData] = useState<TeacherDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    setLoading(true);
    setErr('');
    getMyTeacherDashboard()
      .then(setData)
      .catch((e) => {
        const msg =
          e?.response?.status === 404
            ? isAr
              ? 'لا يوجد ملف مدرس مرتبط بهذا الحساب.'
              : 'No teacher profile linked to this account.'
            : isAr
              ? 'تعذر تحميل لوحة المدرس.'
              : 'Could not load teacher dashboard.';
        setErr(msg);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [isAr]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 360 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (err || !data) {
    return <Alert severity="error">{err || (isAr ? 'لا توجد بيانات' : 'No data')}</Alert>;
  }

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

  const courseTable = (rows: typeof data.currentCourses, empty: string) => (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
            <TableCell>{isAr ? 'الفصل / السنة' : 'Term / year'}</TableCell>
            <TableCell align="right">{isAr ? 'الطلاب' : 'Students'}</TableCell>
            <TableCell align="right">{isAr ? 'متوسط الصف' : 'Class avg %'}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <Typography variant="body2" color="text.secondary">
                  {empty}
                </Typography>
              </TableCell>
            </TableRow>
          )}
          {rows.map((r) => (
            <TableRow key={`${r.courseId}-${r.semester}`}>
              <TableCell>
                {r.code} — {r.name}
              </TableCell>
              <TableCell>
                {r.semester} {r.year}
              </TableCell>
              <TableCell align="right">{r.enrollmentCount}</TableCell>
              <TableCell align="right">
                {r.classAveragePercent != null ? `${r.classAveragePercent.toFixed(1)}%` : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const studentTable = (rows: typeof data.studentsCurrentTerm, empty: string) => (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{isAr ? 'الطالب' : 'Student'}</TableCell>
            <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
            <TableCell>{isAr ? 'الفصل' : 'Term'}</TableCell>
            <TableCell align="right">{isAr ? 'المعدل' : 'GPA'}</TableCell>
            <TableCell>{isAr ? 'الحالة' : 'Status'}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5}>
                <Typography variant="body2" color="text.secondary">
                  {empty}
                </Typography>
              </TableCell>
            </TableRow>
          )}
          {rows.map((r) => (
            <TableRow key={`${r.studentId}-${r.courseId}-${r.semester}-${r.year}`}>
              <TableCell>
                {r.studentName}
                <Typography variant="caption" sx={{ display: 'block' }} color="text.secondary">
                  {r.studentNumber}
                </Typography>
              </TableCell>
              <TableCell>
                {r.courseCode} — {r.courseName}
              </TableCell>
              <TableCell>
                {r.semester} {r.year}
              </TableCell>
              <TableCell align="right">{r.gpa.toFixed(2)}</TableCell>
              <TableCell>{r.enrollmentStatus}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          {isAr ? `لوحة المدرس — ${data.displayName}` : `Teaching dashboard — ${data.displayName}`}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {isAr ? 'موادك، طلابك، وتحليلات خاصة بك فقط' : 'Your courses, your students, and your analytics only'}
        </Typography>
      </Box>

      <Box sx={{ ...grid3, mb: 2 }}>
        <KpiCard title={isAr ? 'مواد الفصل الحالي' : 'Current courses'} value={data.currentCourses.length} icon={<MenuBookIcon />} />
        <KpiCard
          title={isAr ? 'طلاب الفصل الحالي' : 'Students (this term)'}
          value={data.studentsCurrentTerm.length}
          icon={<SchoolIcon />}
          accent="#2e7d32"
        />
        <KpiCard
          title={isAr ? 'مواد سابقة' : 'Past courses'}
          value={data.pastCourses.length}
          icon={<TrendingUpIcon />}
          accent="#1565c0"
        />
      </Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'مواد الفصل الحالي' : 'Current term courses'}
      </Typography>
      <Box sx={{ mb: 3 }}>{courseTable(data.currentCourses, isAr ? 'لا توجد مواد للفصل الحالي' : 'No courses this term')}</Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'مواد سابقة' : 'Past courses'}
      </Typography>
      <Box sx={{ mb: 3 }}>{courseTable(data.pastCourses, isAr ? 'لا توجد مواد سابقة' : 'No past courses')}</Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'طلاب الفصل الحالي' : 'Students — current term'}
      </Typography>
      <Box sx={{ mb: 3 }}>
        {studentTable(data.studentsCurrentTerm, isAr ? 'لا يوجد طلاب مسجلون' : 'No students this term')}
      </Box>

      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'طلاب — فصول سابقة' : 'Students — past terms'}
      </Typography>
      <Box sx={{ mb: 3 }}>
        {studentTable(data.studentsPastTerms, isAr ? 'لا يوجد سجل سابق' : 'No past enrollments')}
      </Box>

      <Box sx={{ ...grid2, mb: 2 }}>
        <ChartCard
          title={isAr ? 'متوسط الصف حسب المادة' : 'Class average by course'}
          subtitle={isAr ? 'جميع طلابك في كل مادة' : 'All your students per course'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.averagePercentByCourse} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="value" fill={chartAccent} name={isAr ? '%' : '%'} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          title={isAr ? 'توزيع الدرجات (طلابك)' : 'Grade spread (your students)'}
          subtitle={isAr ? 'عدد الدرجات في كل نطاق' : 'Count of grades in each band'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.gradeDistribution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#00897b" name={isAr ? 'العدد' : 'Count'} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <LightbulbOutlinedIcon color="primary" />
          {isAr ? 'توصيات وتوجيهات' : 'Teaching insights'}
        </Typography>
        <Stack spacing={1}>
          {data.teachingInsights.map((line, i) => (
            <Typography key={i} variant="body2">
              • {line}
            </Typography>
          ))}
        </Stack>
      </Paper>
    </Box>
  );
};

const DashboardRouter: React.FC = () => {
  if (isAdmin()) return <DashboardPage />;
  if (isStudent()) return <StudentRoleDashboard />;
  if (isTeacher()) return <TeacherRoleDashboard />;
  return <DashboardPage />;
};

export default DashboardRouter;
