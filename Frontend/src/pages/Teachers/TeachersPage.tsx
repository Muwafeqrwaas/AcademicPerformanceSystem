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
  CircularProgress,
  IconButton,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher, Teacher } from '../../api/teacherService';
import { isAdmin } from '../../utils/roles';

const TeachersPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [rows, setRows] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    userId: '',
    firstName: '',
    lastName: '',
    specialization: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      setRows(await getTeachers());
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
    setForm({ userId: '', firstName: '', lastName: '', specialization: '' });
    setOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditId(t.id);
    setForm({
      userId: t.userId,
      firstName: t.firstName,
      lastName: t.lastName,
      specialization: t.specialization,
    });
    setOpen(true);
  };

  const submit = async () => {
    if (!form.userId || !form.firstName) return;
    if (editId) await updateTeacher(editId, form);
    else await createTeacher(form);
    setOpen(false);
    await load();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? 'حذف المعلم؟' : 'Delete teacher?')) return;
    await deleteTeacher(id);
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
          {isAr ? 'المعلمون' : 'Teachers'}
        </Typography>
        {isAdmin() && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            {isAr ? 'إضافة' : 'Add'}
          </Button>
        )}
      </Box>
      <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: 'action.hover' }}>
            <TableRow>
              <TableCell>{isAr ? 'الاسم' : 'Name'}</TableCell>
              <TableCell>{isAr ? 'التخصص' : 'Specialization'}</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>UserId</TableCell>
              {isAdmin() && <TableCell align="right">{isAr ? 'إجراءات' : 'Actions'}</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((t) => (
              <TableRow key={t.id} hover>
                <TableCell>
                  {t.firstName} {t.lastName}
                </TableCell>
                <TableCell>{t.specialization}</TableCell>
                <TableCell>{t.email ?? '—'}</TableCell>
                <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{t.userId}</TableCell>
                {isAdmin() && (
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => openEdit(t)}>
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => remove(t.id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={isAdmin() ? 5 : 4} align="center">
                  {isAr ? 'لا يوجد معلمون' : 'No teachers'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {isAdmin() && (
        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>{editId ? (isAr ? 'تعديل معلم' : 'Edit teacher') : isAr ? 'معلم جديد' : 'New teacher'}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              label="UserId (AspNetUsers)"
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              fullWidth
              helperText={isAr ? 'اربط بحساب مستخدم موجود' : 'Link to an existing user account id'}
            />
            <TextField
              label={isAr ? 'الاسم الأول' : 'First name'}
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              fullWidth
            />
            <TextField
              label={isAr ? 'اسم العائلة' : 'Last name'}
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              fullWidth
            />
            <TextField
              label={isAr ? 'التخصص' : 'Specialization'}
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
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

export default TeachersPage;
