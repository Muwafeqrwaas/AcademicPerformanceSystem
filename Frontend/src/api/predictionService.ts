import { http } from './http';

export type StudentPerformanceFeatures = {
  school: string;
  sex: string;
  age: number;
  address: string;
  famsize: string;
  pstatus: string;
  medu: number;
  fedu: number;
  mjob: string;
  fjob: string;
  reason: string;
  guardian: string;
  traveltime: number;
  studytime: number;
  failures: number;
  schoolsup: string;
  famsup: string;
  paid: string;
  activities: string;
  nursery: string;
  higher: string;
  internet: string;
  romantic: string;
  famrel: number;
  freetime: number;
  goout: number;
  dalc: number;
  walc: number;
  health: number;
  absences: number;
  g1: number;
  g2: number;
};

export type PredictionMetrics = {
  rsquared: number;
  rootMeanSquaredError: number;
  meanAbsoluteError: number;
};

export const getPredictionMetrics = async (): Promise<PredictionMetrics> => {
  const { data } = await http.get<PredictionMetrics>('/api/Prediction/metrics');
  return data;
};

export const predictGrade = async (
  body: StudentPerformanceFeatures
): Promise<{ predictedFinalGradeG3: number }> => {
  const { data } = await http.post<{ predictedFinalGradeG3: number }>(
    '/api/Prediction/grade',
    {
      school: body.school,
      sex: body.sex,
      age: body.age,
      address: body.address,
      famsize: body.famsize,
      pstatus: body.pstatus,
      medu: body.medu,
      fedu: body.fedu,
      mjob: body.mjob,
      fjob: body.fjob,
      reason: body.reason,
      guardian: body.guardian,
      traveltime: body.traveltime,
      studytime: body.studytime,
      failures: body.failures,
      schoolsup: body.schoolsup,
      famsup: body.famsup,
      paid: body.paid,
      activities: body.activities,
      nursery: body.nursery,
      higher: body.higher,
      internet: body.internet,
      romantic: body.romantic,
      famrel: body.famrel,
      freetime: body.freetime,
      goout: body.goout,
      dalc: body.dalc,
      walc: body.walc,
      health: body.health,
      absences: body.absences,
      g1: body.g1,
      g2: body.g2,
    }
  );
  return data;
};
