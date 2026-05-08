import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useTranslation } from 'react-i18next';
import {
  getAcademicRecord,
  getStudentPerformance,
  getStudentCompare,
  AcademicRecord,
} from '../../api/studentService';
import { generateRecommendations } from '../../api/recommendationService';

const AcademicRecordPage: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [data, setData] = useState<AcademicRecord | null>(null);
  const [perf, setPerf] = useState<any>(null);
  const [cmp, setCmp] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    let ok = true;
    setLoading(true);
    Promise.all([getAcademicRecord(studentId), getStudentPerformance(studentId), getStudentCompare(studentId)])
      .then(([a, p, c]) => {
        if (ok) {
          setData(a);
          setPerf(p);
          setCmp(c);
        }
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
  }, [studentId]);

  const genRec = async () => {
    if (!studentId) return;
    await generateRecommendations(studentId);
    alert(isAr ? 'تم توليد التوصيات' : 'Recommendations generated');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!data?.student) {
    return <Typography>{isAr ? 'غير موجود' : 'Not found'}</Typography>;
  }

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/students')} sx={{ mb: 2 }}>
        {isAr ? 'الطلاب' : 'Students'}
      </Button>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
        {data.student.firstName} {data.student.lastName}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        #{data.student.studentNumber} · GPA {data.student.gpa}
      </Typography>

      {perf && (
        <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            {isAr ? 'تحليل الأداء' : 'Performance analysis'}
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {isAr ? 'المتوسط العام' : 'Overall average'}: {perf.overallAveragePercent?.toFixed?.(1) ?? perf.overallAveragePercent}%
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
            {(perf.strengths as string[])?.map((x: string) => (
              <Chip key={x} label={x} color="success" size="small" />
            ))}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {(perf.weaknesses as string[])?.map((x: string) => (
              <Chip key={x} label={x} color="warning" size="small" />
            ))}
          </Box>
        </Paper>
      )}

      {cmp && (
        <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            {isAr ? 'مقارنة الأداء' : 'Performance comparison'}
          </Typography>
          <Typography variant="body2">
            {isAr ? 'معدلك' : 'Your GPA'}: {cmp.studentGpa?.toFixed?.(2) ?? cmp.studentGpa} · {isAr ? 'متوسط المجموعة' : 'Cohort avg'}:{' '}
            {cmp.cohortAverageGpa?.toFixed?.(2) ?? cmp.cohortAverageGpa} ({cmp.cohortLabel}, n={cmp.cohortSize})
          </Typography>
        </Paper>
      )}

      <Box sx={{ mb: 2 }}>
        <Button variant="outlined" onClick={genRec}>
          {isAr ? 'توليد توصيات' : 'Generate recommendations'}
        </Button>
      </Box>

      <Typography variant="h6" sx={{ mb: 1 }}>
        {isAr ? 'التسجيلات' : 'Enrollments'}
      </Typography>
      <TableContainer component={Paper} sx={{ mb: 3, borderRadius: 2 }} elevation={0}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
              <TableCell>{isAr ? 'الفصل' : 'Term'}</TableCell>
              <TableCell>{isAr ? 'الحالة' : 'Status'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.enrollments.map((e: any) => (
              <TableRow key={e.id}>
                <TableCell>
                  {e.courseCode} {e.courseName}
                </TableCell>
                <TableCell>
                  {e.semester} {e.year}
                </TableCell>
                <TableCell>{e.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>
        {isAr ? 'الدرجات' : 'Grades'}
      </Typography>
      <TableContainer component={Paper} sx={{ mb: 3, borderRadius: 2 }} elevation={0}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
              <TableCell>{isAr ? 'الدرجة' : 'Score'}</TableCell>
              <TableCell>{isAr ? 'التاريخ' : 'Date'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.grades.map((g: any) => (
              <TableRow key={g.id}>
                <TableCell>
                  {g.courseCode} {g.courseName}
                </TableCell>
                <TableCell>
                  {g.score} / {g.maxScore}
                </TableCell>
                <TableCell>{new Date(g.gradedAt).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" sx={{ mb: 1 }}>
        {isAr ? 'المعدلات الفصلية' : 'Term GPA history'}
      </Typography>
      <TableContainer component={Paper} sx={{ borderRadius: 2 }} elevation={0}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{isAr ? 'الفصل' : 'Term'}</TableCell>
              <TableCell>{isAr ? 'المعدل الفصلي' : 'Term GPA'}</TableCell>
              <TableCell>{isAr ? 'التراكمي' : 'CGPA'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.gpaHistory.map((h, i) => (
              <TableRow key={i}>
                <TableCell>
                  {h.semester} {h.year}
                </TableCell>
                <TableCell>{h.termGpa}</TableCell>
                <TableCell>{h.cumulativeGpa}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default AcademicRecordPage;
