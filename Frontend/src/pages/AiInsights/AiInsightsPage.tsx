import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import {
  getPredictionMetrics,
  predictGrade,
  PredictionMetrics,
  StudentPerformanceFeatures,
} from '../../api/predictionService';

const defaultFeatures = (): StudentPerformanceFeatures => ({
  school: 'GP',
  sex: 'F',
  age: 18,
  address: 'U',
  famsize: 'GT3',
  pstatus: 'A',
  medu: 4,
  fedu: 4,
  mjob: 'at_home',
  fjob: 'teacher',
  reason: 'course',
  guardian: 'mother',
  traveltime: 2,
  studytime: 2,
  failures: 0,
  schoolsup: 'yes',
  famsup: 'no',
  paid: 'no',
  activities: 'no',
  nursery: 'yes',
  higher: 'yes',
  internet: 'no',
  romantic: 'no',
  famrel: 4,
  freetime: 3,
  goout: 4,
  dalc: 1,
  walc: 1,
  health: 3,
  absences: 6,
  g1: 5,
  g2: 6,
});

const AiInsightsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [metrics, setMetrics] = useState<PredictionMetrics | null>(null);
  const [features, setFeatures] = useState<StudentPerformanceFeatures>(defaultFeatures);
  const [result, setResult] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    getPredictionMetrics()
      .then(setMetrics)
      .catch(() => setMetrics(null));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr('');
    setResult(null);
    try {
      const r = await predictGrade(features);
      setResult(r.predictedFinalGradeG3);
    } catch {
      setErr(isAr ? 'فشل التنبؤ' : 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const num = (k: keyof StudentPerformanceFeatures, v: string) => {
    const n = parseFloat(v);
    setFeatures((f) => ({ ...f, [k]: Number.isFinite(n) ? n : 0 }));
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 2, fontWeight: 700 }}>
        {isAr ? 'التنبؤ بالأداء (G3) — ML.NET' : 'Performance prediction (G3) — ML.NET'}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {isAr
          ? 'نموذج انحدار يعتمد على بيانات UCI (student_data.csv) مع ترميز فئات وFastTree، بروح نهج Kaggle.'
          : 'Regression on UCI student_data.csv with one-hot categoricals and FastTree, Kaggle-style workflow.'}
      </Typography>

      {metrics && (
        <Alert severity="info" sx={{ mb: 2 }}>
          R² = {metrics.rsquared.toFixed(4)}, RMSE = {metrics.rootMeanSquaredError.toFixed(3)}, MAE ={' '}
          {metrics.meanAbsoluteError.toFixed(3)}
        </Alert>
      )}

      {err && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {err}
        </Alert>
      )}

      <Paper component="form" onSubmit={submit} sx={{ p: 3 }}>
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
          <TextField
            label="G1"
            type="number"
            size="small"
            value={features.g1}
            onChange={(e) => num('g1', e.target.value)}
            sx={{ width: 120 }}
          />
          <TextField
            label="G2"
            type="number"
            size="small"
            value={features.g2}
            onChange={(e) => num('g2', e.target.value)}
            sx={{ width: 120 }}
          />
          <TextField
            label={isAr ? 'ساعات الدراسة' : 'Study time'}
            type="number"
            size="small"
            value={features.studytime}
            onChange={(e) => num('studytime', e.target.value)}
            sx={{ width: 140 }}
          />
          <TextField
            label={isAr ? 'غياب' : 'Absences'}
            type="number"
            size="small"
            value={features.absences}
            onChange={(e) => num('absences', e.target.value)}
            sx={{ width: 120 }}
          />
          <TextField
            label={isAr ? 'فشل سابق' : 'Past failures'}
            type="number"
            size="small"
            value={features.failures}
            onChange={(e) => num('failures', e.target.value)}
            sx={{ width: 140 }}
          />
        </Stack>
        <Box sx={{ mt: 3 }}>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? <CircularProgress size={22} /> : isAr ? 'تنبؤ' : 'Predict'}
          </Button>
        </Box>
        {result != null && (
          <Typography sx={{ mt: 3 }} variant="h6">
            {isAr ? 'الدرجة المتوقعة (G3): ' : 'Predicted final grade (G3): '}
            <strong>{result.toFixed(2)}</strong>
          </Typography>
        )}
      </Paper>
    </Box>
  );
};

export default AiInsightsPage;
