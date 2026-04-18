import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { getAnalyticsSummary, AnalyticsSummary } from '../../api/analyticsService';

const AnalyticsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const isAr = i18n.language === 'ar';

  useEffect(() => {
    getAnalyticsSummary()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const chartData =
    data?.gradeDistribution != null
      ? Object.entries(data.gradeDistribution).map(([range, count]) => ({
          range,
          count,
        }))
      : [];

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
        {isAr ? 'التحليلات والاتجاهات' : 'Analytics & trends'}
      </Typography>
      <Paper sx={{ p: 2, height: 400 }}>
        <Typography variant="subtitle1" sx={{ mb: 2 }}>
          {isAr ? 'توزيع الدرجات (من السجلات)' : 'Grade distribution (from records)'}
        </Typography>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" fill="#1976d2" name={isAr ? 'العدد' : 'Count'} />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
};

export default AnalyticsPage;
