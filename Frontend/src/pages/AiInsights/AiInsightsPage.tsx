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
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useTranslation } from 'react-i18next';
import {
  getPredictionMetrics,
  predictGrade,
  predictCluster,
  predictClusterFromMySurvey,
  getMyStudentSurvey,
  PredictionMetrics,
  StudentPerformanceFeatures,
  StudentPredictionResult,
} from '../../api/predictionService';
import { isStudent } from '../../utils/roles';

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
  g3: 6,
});

const AiInsightsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [metrics, setMetrics] = useState<PredictionMetrics | null>(null);
  const [features, setFeatures] = useState<StudentPerformanceFeatures>(defaultFeatures);
  const [result, setResult] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [clusterResult, setClusterResult] = useState<StudentPredictionResult | null>(null);
  const [clusterLoading, setClusterLoading] = useState(false);
  const [clusterErr, setClusterErr] = useState('');

  useEffect(() => {
    getPredictionMetrics()
      .then(setMetrics)
      .catch(() => setMetrics(null));
  }, []);

  useEffect(() => {
    if (!isStudent()) return;
    let cancelled = false;
    (async () => {
      try {
        const s = await getMyStudentSurvey();
        if (cancelled) return;
        setFeatures((prev) => ({
          ...s,
          g3: prev.g3,
        }));
        const c = await predictClusterFromMySurvey();
        if (!cancelled) setClusterResult(c);
      } catch {
        /* no survey / legacy account / clustering service down */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submitCluster = async () => {
    setClusterLoading(true);
    setClusterErr('');
    setClusterResult(null);
    try {
      const r = await predictCluster({
        g1: features.g1,
        g2: features.g2,
        g3: features.g3,
        studytime: features.studytime,
        failures: features.failures,
        goout: features.goout,
        dalc: features.dalc,
        walc: features.walc,
        absences: features.absences,
      });
      setClusterResult(r);
    } catch {
      setClusterErr(isAr ? 'فشل التجميع' : 'Clustering request failed');
    } finally {
      setClusterLoading(false);
    }
  };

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

      {isStudent() && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {isAr
            ? 'إن وُجد استبيان عند التسجيل، تُحمّل حقول UCI تلقائياً؛ يمكنك تعديلها ثم التنبؤ بنفس مسار student_data.csv.'
            : 'If you completed the registration survey, UCI fields load automatically; edit and predict using the same pipeline as student_data.csv.'}
        </Alert>
      )}

      {err && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {err}
        </Alert>
      )}
      {clusterErr && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {clusterErr}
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
            label="G3"
            type="number"
            size="small"
            value={features.g3}
            onChange={(e) => num('g3', e.target.value)}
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
          <TextField
            label={isAr ? 'خروج مع الأصدقاء' : 'Go out (1–5)'}
            type="number"
            size="small"
            value={features.goout}
            onChange={(e) => num('goout', e.target.value)}
            sx={{ width: 140 }}
          />
          <TextField
            label={isAr ? 'كحول أيام الأسبوع' : 'Workday alcohol (1–5)'}
            type="number"
            size="small"
            value={features.dalc}
            onChange={(e) => num('dalc', e.target.value)}
            sx={{ width: 160 }}
          />
          <TextField
            label={isAr ? 'كحول عطلة' : 'Weekend alcohol (1–5)'}
            type="number"
            size="small"
            value={features.walc}
            onChange={(e) => num('walc', e.target.value)}
            sx={{ width: 160 }}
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
        <Typography variant="subtitle1" sx={{ mt: 4, mb: 1, fontWeight: 700 }}>
          {isAr ? 'التجميع (Python — FCM + K-Means)' : 'Clustering (Python — FCM + K-Means)'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {isAr
            ? 'للطالب: يُشغَّل مسار التجميع تلقائياً من استبيانك المحفوظ (G3 مُقدَّر بـ ML.NET ثم التجميع في Python). يمكنك تعديل الحقول وإعادة «تحليل الشريحة» يدوياً.'
            : 'For students: clustering runs automatically from your saved survey (G3 estimated with ML.NET, then Python pipeline). Edit fields and use Run segmentation to override.'}
        </Typography>
        <Button type="button" variant="outlined" onClick={submitCluster} disabled={clusterLoading}>
          {clusterLoading ? <CircularProgress size={22} /> : isAr ? 'تحليل الشريحة' : 'Run segmentation'}
        </Button>
        {clusterResult && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1">
              <strong>{clusterResult.clusterLabel}</strong> — {isAr ? 'ثقة' : 'confidence'}{' '}
              {(clusterResult.confidence * 100).toFixed(1)}% — {clusterResult.source}
            </Typography>
            {clusterResult.isBorderline && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                {isAr ? 'طالب حدودي (عضوية ضبابية غير حاسمة)' : 'Borderline (ambiguous fuzzy membership)'}
              </Alert>
            )}
            <Typography variant="subtitle2" sx={{ mt: 2 }}>
              {isAr ? 'توصيات' : 'Recommendations'}
            </Typography>
            <ul style={{ marginTop: 4 }}>
              {clusterResult.recommendations.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {(clusterResult.optimalK != null ||
              clusterResult.trainingSilhouette != null ||
              (clusterResult.pipelineStepSummary?.length ?? 0) > 0) && (
              <Accordion variant="outlined" sx={{ mt: 2 }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography fontWeight={600}>
                    {isAr
                      ? 'مخرجات مسار التجميع (الخطوات 1–11)'
                      : 'Clustering pipeline output (steps 1–11)'}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack spacing={1}>
                    {clusterResult.optimalK != null && (
                      <Typography variant="body2">
                        {isAr ? 'أفضل k (عدد المجموعات): ' : 'Optimal k: '}
                        <strong>{clusterResult.optimalK}</strong>
                        {clusterResult.trainingSampleCount != null &&
                          ` — ${isAr ? 'عيّنات التدريب' : 'training samples'}: ${clusterResult.trainingSampleCount}`}
                      </Typography>
                    )}
                    {clusterResult.trainingSilhouette != null && (
                      <Typography variant="body2">
                        Silhouette (train):{' '}
                        <strong>{clusterResult.trainingSilhouette.toFixed(4)}</strong>
                      </Typography>
                    )}
                    {clusterResult.trainingDaviesBouldin != null && (
                      <Typography variant="body2">
                        Davies–Bouldin:{' '}
                        <strong>{clusterResult.trainingDaviesBouldin.toFixed(4)}</strong>
                      </Typography>
                    )}
                    {clusterResult.engineeredFeatures &&
                      Object.keys(clusterResult.engineeredFeatures).length > 0 && (
                        <Typography variant="body2" component="div">
                          {isAr ? 'ميزات مُهندسة لهذا الطلب:' : 'Engineered features (this request):'}
                          <Box
                            component="ul"
                            sx={{ m: '4px 0 0 0', pl: 2, fontFamily: 'monospace', fontSize: '0.85rem' }}
                          >
                            {Object.entries(clusterResult.engineeredFeatures).map(([k, v]) => (
                              <li key={k}>
                                {k}: {typeof v === 'number' ? v.toFixed(4) : v}
                              </li>
                            ))}
                          </Box>
                        </Typography>
                      )}
                    {clusterResult.pipelineStepSummary && clusterResult.pipelineStepSummary.length > 0 && (
                      <Typography variant="body2" component="div">
                        {isAr ? 'آخر خطوات مسجّلة:' : 'Latest logged steps:'}
                        <Box
                          component="ol"
                          sx={{ m: '4px 0 0 0', pl: 2, maxHeight: 220, overflow: 'auto' }}
                        >
                          {clusterResult.pipelineStepSummary.map((s, i) => (
                            <li key={`${i}-${s.slice(0, 24)}`}>{s}</li>
                          ))}
                        </Box>
                      </Typography>
                    )}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            )}
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default AiInsightsPage;
