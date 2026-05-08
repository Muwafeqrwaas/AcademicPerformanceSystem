import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { getCourses, createCourse, updateCourse, deleteCourse, Course, CreateCoursePayload } from '../../api/courseService';
import { getDepartments } from '../../api/departmentService';
import { getTeachers } from '../../api/teacherService';
import { isAdmin, isTeacherOrAdmin } from '../../utils/roles';

const CoursesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const [rows, setRows] = useState<Course[]>([]);
  const [depts, setDepts] = useState<{ id: number; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const defaultYear = new Date().getFullYear();
  const [form, setForm] = useState<CreateCoursePayload>({
    code: '',
    name: '',
    credits: 3,
    departmentId: 1,
    teacherId: null,
    semester: `Fall ${defaultYear}`,
    year: defaultYear,
  });

  const isAr = i18n.language === 'ar';

  const load = async () => {
    setLoading(true);
    try {
      const [c, d, t] = await Promise.all([getCourses(), getDepartments(), getTeachers()]);
      setRows(c);
      setDepts(d);
      setTeachers(t);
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
    setForm({
      code: '',
      name: '',
      credits: 3,
      departmentId: depts[0]?.id ?? 1,
      teacherId: null,
      semester: `Fall ${defaultYear}`,
      year: defaultYear,
    });
    setOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditId(c.id);
    setForm({
      code: c.code,
      name: c.name,
      credits: c.credits,
      departmentId: c.departmentId,
      teacherId: c.teacherId ?? null,
      semester: c.semester,
      year: c.year ?? defaultYear,
    });
    setOpen(true);
  };

  const submit = async () => {
    if (editId != null) await updateCourse(editId, form);
    else await createCourse(form);
    setOpen(false);
    await load();
  };

  const remove = async (id: number) => {
    if (!isAdmin() || !confirm(isAr ? 'حذف المادة؟' : 'Delete course?')) return;
    await deleteCourse(id);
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
          {isAr ? 'المواد الدراسية' : 'Courses'}
        </Typography>
        {isTeacherOrAdmin() && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            {isAr ? 'إضافة مادة' : 'Add course'}
          </Button>
        )}
      </Box>
      <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الرمز' : 'Code'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'المادة' : 'Name'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الساعات' : 'Credits'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'القسم' : 'Department'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'المعلم' : 'Teacher'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الفصل / السنة' : 'Term / year'}</TableCell>
              {isTeacherOrAdmin() && (
                <TableCell sx={{ color: 'white' }} align="right">
                  {isAr ? 'إجراءات' : 'Actions'}
                </TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>{c.code}</TableCell>
                <TableCell>{c.name}</TableCell>
                <TableCell>{c.credits}</TableCell>
                <TableCell>{c.departmentName ?? '—'}</TableCell>
                <TableCell>{c.teacherName ?? '—'}</TableCell>
                <TableCell>
                  {c.semester} {c.year ?? '—'}
                </TableCell>
                {isTeacherOrAdmin() && (
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => openEdit(c)}>
                      <Edit fontSize="small" />
                    </IconButton>
                    {isAdmin() && (
                      <IconButton size="small" color="error" onClick={() => remove(c.id)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  {isAr ? 'لا توجد مواد' : 'No courses'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {isTeacherOrAdmin() && (
        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>{editId != null ? (isAr ? 'تعديل مادة' : 'Edit course') : isAr ? 'مادة جديدة' : 'New course'}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              label={isAr ? 'الرمز' : 'Code'}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              fullWidth
            />
            <TextField
              label={isAr ? 'الاسم' : 'Name'}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              fullWidth
            />
            <TextField
              type="number"
              label={isAr ? 'الساعات' : 'Credits'}
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
              fullWidth
            />
            <TextField
              select
              label={isAr ? 'القسم' : 'Department'}
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: Number(e.target.value) })}
              fullWidth
            >
              {depts.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label={isAr ? 'المعلم (اختياري)' : 'Teacher (optional)'}
              value={form.teacherId ?? ''}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value || null })}
              fullWidth
            >
              <MenuItem value="">{isAr ? '—' : '—'}</MenuItem>
              {teachers.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.firstName} {t.lastName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={isAr ? 'الفصل الدراسي' : 'Semester'}
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              fullWidth
            />
            <TextField
              type="number"
              label={isAr ? 'السنة الأكاديمية' : 'Academic year'}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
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
      )}
    </Box>
  );
};

export default CoursesPage;
