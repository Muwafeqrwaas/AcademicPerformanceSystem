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
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { getCourses, Course } from '../../api/courseService';

const CoursesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const [rows, setRows] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const isAr = i18n.language === 'ar';

  useEffect(() => {
    getCourses()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>
        {isAr ? 'المواد الدراسية' : 'Courses'}
      </Typography>
      <TableContainer component={Paper} elevation={2}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الرمز' : 'Code'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'المادة' : 'Name'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الساعات' : 'Credits'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'القسم' : 'Department'}</TableCell>
              <TableCell sx={{ color: 'white' }}>{isAr ? 'الفصل' : 'Semester'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>{c.code}</TableCell>
                <TableCell>{c.name}</TableCell>
                <TableCell>{c.credits}</TableCell>
                <TableCell>{c.departmentName ?? '—'}</TableCell>
                <TableCell>{c.semester}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  {isAr ? 'لا توجد مواد' : 'No courses'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default CoursesPage;
