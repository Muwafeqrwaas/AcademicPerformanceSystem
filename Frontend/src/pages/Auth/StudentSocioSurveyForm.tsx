import React from 'react';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import type { StudentPerformanceFeatures } from '../../api/predictionService';
import {
  uciAddress,
  uciFamsize,
  uciGuardian,
  uciJobs,
  uciPstatus,
  uciReason,
  uciSchools,
  uciSex,
  uciYesNo,
} from './uciSurveyDefaults';

type Props = {
  value: StudentPerformanceFeatures;
  onChange: (next: StudentPerformanceFeatures) => void;
  isAr: boolean;
};

const StudentSocioSurveyForm: React.FC<Props> = ({ value, onChange, isAr }) => {
  const patch = (partial: Partial<StudentPerformanceFeatures>) => onChange({ ...value, ...partial });

  const num = (k: keyof StudentPerformanceFeatures, raw: string) => {
    const n = parseFloat(raw);
    patch({ [k]: Number.isFinite(n) ? n : 0 } as Partial<StudentPerformanceFeatures>);
  };

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        {isAr ? 'الاستبيان الأكاديمي والاجتماعي (مطابق لـ UCI)' : 'Socio-academic survey (UCI student_data.csv)'}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {isAr
          ? 'هذه الحقول نفسها التي يدرّب عليها نموذج التنبؤ من ملف student_data.csv.'
          : 'Same attributes used to train the grade prediction model from student_data.csv.'}
      </Typography>

      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select fullWidth label={isAr ? 'المدرسة' : 'School'} value={value.school} onChange={(e) => patch({ school: e.target.value })}>
            {uciSchools.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label={isAr ? 'الجنس' : 'Sex'} value={value.sex} onChange={(e) => patch({ sex: e.target.value })}>
            {uciSex.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'العمر' : 'Age'}
            value={value.age}
            onChange={(e) => num('age', e.target.value)}
            slotProps={{ htmlInput: { min: 15, max: 25 } }}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select fullWidth label={isAr ? 'العنوان' : 'Address'} value={value.address} onChange={(e) => patch({ address: e.target.value })}>
            {uciAddress.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label={isAr ? 'حجم العائلة' : 'Family size'} value={value.famsize} onChange={(e) => patch({ famsize: e.target.value })}>
            {uciFamsize.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label={isAr ? 'حالة الوالدين' : 'Parent status'} value={value.pstatus} onChange={(e) => patch({ pstatus: e.target.value })}>
            {uciPstatus.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'تعليم الأم' : 'Mother education (0–4)'}
            value={value.medu}
            onChange={(e) => num('medu', e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 4 } }}
          />
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'تعليم الأب' : 'Father education (0–4)'}
            value={value.fedu}
            onChange={(e) => num('fedu', e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 4 } }}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select fullWidth label={isAr ? 'عمل الأم' : "Mother's job"} value={value.mjob} onChange={(e) => patch({ mjob: e.target.value })}>
            {uciJobs.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label={isAr ? 'عمل الأب' : "Father's job"} value={value.fjob} onChange={(e) => patch({ fjob: e.target.value })}>
            {uciJobs.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select fullWidth label={isAr ? 'سبب الاختيار' : 'Reason'} value={value.reason} onChange={(e) => patch({ reason: e.target.value })}>
            {uciReason.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label={isAr ? 'الوصي' : 'Guardian'} value={value.guardian} onChange={(e) => patch({ guardian: e.target.value })}>
            {uciGuardian.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'وقت السفر للمدرسة (1–4)' : 'Travel time (1–4)'}
            value={value.traveltime}
            onChange={(e) => num('traveltime', e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: 4 } }}
          />
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'وقت الدراسة (1–4)' : 'Study time (1–4)'}
            value={value.studytime}
            onChange={(e) => num('studytime', e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: 4 } }}
          />
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'رسوب سابق' : 'Past failures (0–4)'}
            value={value.failures}
            onChange={(e) => num('failures', e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 4 } }}
          />
        </Stack>

        {(
          [
            ['schoolsup', isAr ? 'دعم مدرسي' : 'School support'],
            ['famsup', isAr ? 'دعم عائلي' : 'Family support'],
            ['paid', isAr ? 'دروس مدفوعة' : 'Paid classes'],
            ['activities', isAr ? 'أنشطة' : 'Activities'],
            ['nursery', isAr ? 'حضانة' : 'Nursery'],
            ['higher', isAr ? 'يريد تعليمًا عاليًا' : 'Higher education goal'],
            ['internet', isAr ? 'إنترنت' : 'Internet'],
            ['romantic', isAr ? 'علاقة عاطفية' : 'Romantic'],
          ] as const
        ).map(([key, label]) => (
          <TextField
            key={key}
            select
            fullWidth
            label={label}
            value={value[key]}
            onChange={(e) => patch({ [key]: e.target.value } as Partial<StudentPerformanceFeatures>)}
          >
            {uciYesNo.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        ))}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap' }}>
          {(
            [
              ['famrel', isAr ? 'علاقة عائلية (1–5)' : 'Family relations (1–5)'],
              ['freetime', isAr ? 'وقت فراغ (1–5)' : 'Free time (1–5)'],
              ['goout', isAr ? 'الخروج مع الأصدقاء (1–5)' : 'Going out (1–5)'],
              ['dalc', isAr ? 'استهلاك كحول يومي (1–5)' : 'Workday alcohol (1–5)'],
              ['walc', isAr ? 'استهلاك كحول عطلة (1–5)' : 'Weekend alcohol (1–5)'],
              ['health', isAr ? 'صحة (1–5)' : 'Health (1–5)'],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              type="number"
              sx={{ flex: '1 1 160px' }}
              label={label}
              value={value[key]}
              onChange={(e) => num(key, e.target.value)}
              slotProps={{ htmlInput: { min: 1, max: 5 } }}
            />
          ))}
        </Stack>

        <TextField
          type="number"
          fullWidth
          label={isAr ? 'الغياب' : 'Absences'}
          value={value.absences}
          onChange={(e) => num('absences', e.target.value)}
          slotProps={{ htmlInput: { min: 0, max: 100 } }}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'G1 (0–20)' : 'G1 first period (0–20)'}
            value={value.g1}
            onChange={(e) => num('g1', e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 20, step: 0.5 } }}
          />
          <TextField
            type="number"
            fullWidth
            label={isAr ? 'G2 (0–20)' : 'G2 second period (0–20)'}
            value={value.g2}
            onChange={(e) => num('g2', e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 20, step: 0.5 } }}
          />
        </Stack>
      </Stack>
    </Box>
  );
};

export default StudentSocioSurveyForm;
