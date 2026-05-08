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
import { Add, Delete } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { getEnrollments, createEnrollment, deleteEnrollment, Enrollment } from '../../api/enrollmentService';
import { getAllStudents } from '../../api/studentService';
import { getCourses } from '../../api/courseService';
import { isAdmin } from '../../utils/roles';

const EnrollmentsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    courseId: '' as string | number,
    semester: 'Fall',
    year: new Date().getFullYear(),
    status: 'Active',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [e, s, c] = await Promise.all([getEnrollments(), getAllStudents(), getCourses()]);
      setRows(e);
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

  const submit = async () => {
    if (!form.studentId || !form.courseId) return;
    await createEnrollment({
      studentId: form.studentId,
      courseId: Number(form.courseId),
      semester: form.semester,
      year: form.year,
      status: form.status,
    });
    setOpen(false);
    await load();
  };

  const remove = async (id: number) => {
    if (!isAdmin() || !confirm(isAr ? 'حذف التسجيل؟' : 'Remove enrollment?')) return;
    await deleteEnrollment(id);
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
          {isAr ? 'تسجيل المواد' : 'Enrollments'}
        </Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>
          {isAr ? 'تسجيل جديد' : 'Enroll'}
        </Button>
      </Box>
      <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: 'action.hover' }}>
            <TableRow>
              <TableCell>{isAr ? 'الطالب' : 'Student'}</TableCell>
              <TableCell>{isAr ? 'المادة' : 'Course'}</TableCell>
              <TableCell>{isAr ? 'الفصل' : 'Term'}</TableCell>
              <TableCell>{isAr ? 'الحالة' : 'Status'}</TableCell>
              {isAdmin() && <TableCell align="right">{isAr ? 'حذف' : 'Delete'}</TableCell>}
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
                  {r.semester} {r.year}
                </TableCell>
                <TableCell>{r.status}</TableCell>
                {isAdmin() && (
                  <TableCell align="right">
                    <IconButton size="small" color="error" onClick={() => remove(r.id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={isAdmin() ? 5 : 4} align="center">
                  {isAr ? 'لا توجد تسجيلات' : 'No enrollments'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{isAr ? 'تسجيل طالب في مادة' : 'Enroll student in course'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField
            select
            label={isAr ? 'طالب' : 'Student'}
            value={form.studentId}
            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            fullWidth
          >
            {students.map((s: any) => (
              <MenuItem key={s.id} value={s.id}>
                {s.firstName} {s.lastName}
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
                {c.code}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label={isAr ? 'فصل دراسي' : 'Semester'}
            value={form.semester}
            onChange={(e) => setForm({ ...form, semester: e.target.value })}
            fullWidth
          />
          <TextField
            label={isAr ? 'السنة' : 'Year'}
            type="number"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            fullWidth
          />
          <TextField
            label={isAr ? 'الحالة' : 'Status'}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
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

export default EnrollmentsPage;
