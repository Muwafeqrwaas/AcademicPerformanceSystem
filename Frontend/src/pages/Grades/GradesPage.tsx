import React, { useEffect, useState } from 'react';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  CircularProgress,
  IconButton,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { getGrades, createGrade, updateGrade, deleteGrade, GradeRow } from '../../api/gradeService';
import { getAllStudents } from '../../api/studentService';
import { getCourses } from '../../api/courseService';
import { isAdmin } from '../../utils/roles';

const GradesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [rows, setRows] = useState<GradeRow[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    studentId: '',
    courseId: '' as string | number,
    examId: '' as string,
    score: '',
    maxScore: '100',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [g, s, c] = await Promise.all([getGrades(), getAllStudents(), getCourses()]);
      setRows(g);
      setStudents(s);
      setCourses(c);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ studentId: '', courseId: '', examId: '', score: '', maxScore: '100' });
    setOpen(true);
  };

  const openEdit = (r: GradeRow) => {
    setEditId(r.id);
    setForm({
      studentId: r.studentId,
      courseId: r.courseId,
      examId: r.examId?.toString() ?? '',
      score: String(r.score),
      maxScore: String(r.maxScore),
    });
    setOpen(true);
  };

  const submit = async () => {
    if (!form.studentId || !form.courseId || form.score === '') return;
    const courseId = Number(form.courseId);
    const score = Number(form.score);
    const maxScore = Number(form.maxScore) || 100;
    const examId = form.examId === '' ? null : Number(form.examId);
    if (editId != null) {
      await updateGrade(editId, { score, maxScore });
    } else {
      await createGrade({ studentId: form.studentId, courseId, examId, score, maxScore });
    }
    setOpen(false);
    await load();
  };

  const remove = async (id: number) => {
    if (!isAdmin() || !confirm(isAr ? 'حذف هذه الدرجة؟' : 'Delete this grade?')) return;
    await deleteGrade(id);
    await load();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {isAr ? 'إدارة الدرجات' : 'Grades'}
        </Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
          {isAr ? 'إضافة' : 'Add'}
        </Button>
      </Box>
      <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: 'action.hover' }}>
            <TableRow>
              <TableCell>{isAr ? 'الطالب' : 'Student'}</TableCell>
              <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
              <TableCell>{isAr ? 'الدرجة' : 'Score'}</TableCell>
              <TableCell>{isAr ? 'التاريخ' : 'Date'}</TableCell>
              <TableCell align="right">{isAr ? 'إجراءات' : 'Actions'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>{r.studentName}</TableCell>
                <TableCell>
                  {r.courseCode} — {r.courseName}
                </TableCell>
                <TableCell>
                  {r.score} / {r.maxScore}
                </TableCell>
                <TableCell>{new Date(r.gradedAt).toLocaleString()}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={() => openEdit(r)}>
                    <Edit fontSize="small" />
                  </IconButton>
                  {isAdmin() && (
                    <IconButton size="small" color="error" onClick={() => remove(r.id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  {isAr ? 'لا توجد درجات' : 'No grades'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editId != null ? (isAr ? 'تعديل درجة' : 'Edit grade') : isAr ? 'درجة جديدة' : 'New grade'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {editId == null && (
            <>
              <TextField
                select
                label={isAr ? 'طالب' : 'Student'}
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                fullWidth
              >
                {students.map((s: any) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.studentNumber})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={isAr ? 'مادة' : 'Course'}
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                fullWidth
              >
                {courses.map((c: any) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label={isAr ? 'رقم الاختبار (اختياري)' : 'Exam id (optional)'}
                value={form.examId}
                onChange={(e) => setForm({ ...form, examId: e.target.value })}
                fullWidth
              />
            </>
          )}
          <TextField
            label={isAr ? 'الدرجة' : 'Score'}
            type="number"
            value={form.score}
            onChange={(e) => setForm({ ...form, score: e.target.value })}
            fullWidth
          />
          <TextField
            label={isAr ? 'من' : 'Max'}
            type="number"
            value={form.maxScore}
            onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>{isAr ? 'إلغاء' : 'Cancel'}</Button>
          <Button variant="contained" onClick={submit}>
            {isAr ? 'حفظ' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GradesPage;
