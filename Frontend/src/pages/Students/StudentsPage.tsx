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
  IconButton, 
  TextField, 
  InputAdornment, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Stack,
  Alert,
  CircularProgress,
  Chip
} from '@mui/material';
import { 
  Add, 
  Edit, 
  Delete, 
  Search, 
  Person, 
  Badge 
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getAllStudents, createStudent, updateStudent, deleteStudent } from '../../api/studentService';
import { isAdmin, isTeacherOrAdmin } from '../../utils/roles';
import DescriptionIcon from '@mui/icons-material/Description';

const StudentsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  
  // Modal State
  const [open, setOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    studentNumber: '',
    level: 1,
    departmentId: 1,
    userId: '' // This would normally be linked to a User account
  });

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const data = await getAllStudents();
      setStudents(data);
    } catch (err) {
      setError('Failed to fetch students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleOpen = (student: any = null) => {
    if (student) {
      setEditMode(true);
      setSelectedStudent(student);
      setFormData({
        firstName: student.firstName,
        lastName: student.lastName,
        studentNumber: student.studentNumber,
        level: student.level,
        departmentId: student.departmentId || 1,
        userId: student.userId
      });
    } else {
      setEditMode(false);
      setFormData({ firstName: '', lastName: '', studentNumber: '', level: 1, departmentId: 1, userId: '' });
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setSelectedStudent(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editMode && selectedStudent) {
        await updateStudent(selectedStudent.id, { ...formData, id: selectedStudent.id });
      } else {
        await createStudent(formData);
      }
      fetchStudents();
      handleClose();
    } catch (err) {
      setError('Operation failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(i18n.language === 'ar' ? 'هل أنت متأكد من حذف هذا الطالب؟' : 'Are you sure you want to delete this student?')) {
      try {
        await deleteStudent(id);
        fetchStudents();
      } catch (err) {
        setError('Delete failed');
      }
    }
  };

  const filteredStudents = students.filter(s => 
    s.firstName.toLowerCase().includes(search.toLowerCase()) || 
    s.lastName.toLowerCase().includes(search.toLowerCase()) ||
    s.studentNumber.includes(search)
  );

  if (loading && students.length === 0) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {i18n.language === 'ar' ? 'إدارة الطلاب' : 'Student Management'}
        </Typography>
        {isAdmin() && (
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()} sx={{ px: 3 }}>
            {i18n.language === 'ar' ? 'إضافة طالب' : 'Add Student'}
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder={i18n.language === 'ar' ? 'البحث بالاسم أو الرقم الجامعي...' : 'Search by name or student number...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="primary" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Paper>

      <TableContainer component={Paper} elevation={3}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              <TableCell sx={{ color: 'white' }}>{t('full_name')}</TableCell>
              <TableCell sx={{ color: 'white' }}>{i18n.language === 'ar' ? 'الرقم الجامعي' : 'Student ID'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{i18n.language === 'ar' ? 'المستوى' : 'Level'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{i18n.language === 'ar' ? 'التخصص' : 'Department'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{i18n.language === 'ar' ? 'المعدل' : 'GPA'}</TableCell>
              <TableCell sx={{ color: 'white' }} align="center">{i18n.language === 'ar' ? 'الإجراءات' : 'Actions'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredStudents.map((student) => (
              <TableRow key={student.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Badge color="primary" sx={{ mr: 2 }}>
                      <Person color="action" />
                    </Badge>
                    <Typography sx={{ fontWeight: 500 }}>{student.firstName} {student.lastName}</Typography>
                  </Box>
                  <Typography variant="body2" color="textSecondary">{student.email}</Typography>
                </TableCell>
                <TableCell>{student.studentNumber}</TableCell>
                <TableCell>
                  <Chip label={`${t('level')} ${student.level}`} size="small" variant="outlined" />
                </TableCell>
                <TableCell>{student.departmentName || '-'}</TableCell>
                <TableCell>
                  <Typography sx={{ fontWeight: 700 }} color={Number(student.gpa) < 2 ? 'error' : 'success.main'}>
                    {Number(student.gpa ?? 0).toFixed(2)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  {isTeacherOrAdmin() && (
                    <IconButton
                      onClick={() => navigate(`/students/${student.id}/record`)}
                      color="secondary"
                      title={i18n.language === 'ar' ? 'السجل الأكاديمي' : 'Academic record'}
                    >
                      <DescriptionIcon />
                    </IconButton>
                  )}
                  {isAdmin() && (
                    <>
                      <IconButton onClick={() => handleOpen(student)} color="primary">
                        <Edit />
                      </IconButton>
                      <IconButton onClick={() => handleDelete(student.id)} color="error">
                        <Delete />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {filteredStudents.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                  {i18n.language === 'ar' ? 'لا يوجد طلاب مطابقين للبحث' : 'No students found'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editMode ? (i18n.language === 'ar' ? 'تعديل بيانات طالب' : 'Edit Student') : (i18n.language === 'ar' ? 'إضافة طالب جديد' : 'Add New Student')}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  fullWidth
                  label={i18n.language === 'ar' ? 'الاسم الأول' : 'First Name'}
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
                <TextField
                  fullWidth
                  label={i18n.language === 'ar' ? 'الاسم الأخير' : 'Last Name'}
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </Stack>
              <TextField
                fullWidth
                label={i18n.language === 'ar' ? 'الرقم الجامعي' : 'Student Number'}
                required
                value={formData.studentNumber}
                onChange={(e) => setFormData({ ...formData, studentNumber: e.target.value })}
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label={i18n.language === 'ar' ? 'المستوى' : 'Level'}
                  required
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value, 10) })}
                />
                <TextField
                  fullWidth
                  type="number"
                  label={i18n.language === 'ar' ? 'القسم (رابط)' : 'Department ID'}
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: parseInt(e.target.value, 10) })}
                />
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={handleClose}>{i18n.language === 'ar' ? 'إلغاء' : 'Cancel'}</Button>
            <Button type="submit" variant="contained" color="primary">
              {i18n.language === 'ar' ? 'حفظ' : 'Save'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default StudentsPage;
