import React, { useState } from 'react';
import { Box, Typography, Button, Paper, CircularProgress } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useTranslation } from 'react-i18next';
import { downloadGradesReport, downloadStudentsReport } from '../../api/reportService';

const ReportsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (kind: 'students' | 'grades') => {
    setBusy(kind);
    try {
      if (kind === 'students') await downloadStudentsReport();
      else await downloadGradesReport();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Box sx={{ maxWidth: 640 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
        {isAr ? 'التقارير والتصدير' : 'Reports & export'}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {isAr ? 'تصدير CSV جاهز للطباعة أو Excel' : 'CSV exports ready for Excel or printing'}
      </Typography>
      <Paper sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, borderRadius: 2 }}>
        <Button
          variant="contained"
          startIcon={busy === 'students' ? <CircularProgress size={18} color="inherit" /> : <DownloadIcon />}
          onClick={() => run('students')}
          disabled={busy != null}
        >
          {isAr ? 'تقرير الطلاب (CSV)' : 'Students report (CSV)'}
        </Button>
        <Button
          variant="outlined"
          startIcon={busy === 'grades' ? <CircularProgress size={18} /> : <DownloadIcon />}
          onClick={() => run('grades')}
          disabled={busy != null}
        >
          {isAr ? 'تقرير الدرجات (CSV)' : 'Grades report (CSV)'}
        </Button>
      </Paper>
    </Box>
  );
};

export default ReportsPage;
