import type { StudentPerformanceFeatures } from '../../api/predictionService';

/** Default form state aligned with UCI student_data.csv and ML.NET pipeline. */
export function getDefaultUciSurvey(): StudentPerformanceFeatures {
  return {
    school: 'GP',
    sex: 'F',
    age: 18,
    address: 'U',
    famsize: 'GT3',
    pstatus: 'A',
    medu: 2,
    fedu: 2,
    mjob: 'other',
    fjob: 'other',
    reason: 'course',
    guardian: 'mother',
    traveltime: 2,
    studytime: 2,
    failures: 0,
    schoolsup: 'no',
    famsup: 'yes',
    paid: 'no',
    activities: 'no',
    nursery: 'yes',
    higher: 'yes',
    internet: 'no',
    romantic: 'no',
    famrel: 4,
    freetime: 3,
    goout: 3,
    dalc: 1,
    walc: 1,
    health: 3,
    absences: 6,
    g1: 10,
    g2: 10,
    g3: 10,
  };
}

export const uciSchools = ['GP', 'MS'] as const;
export const uciSex = ['F', 'M'] as const;
export const uciAddress = ['U', 'R'] as const;
export const uciFamsize = ['LE3', 'GT3'] as const;
export const uciPstatus = ['T', 'A'] as const;
export const uciJobs = ['teacher', 'health', 'services', 'at_home', 'other'] as const;
export const uciReason = ['course', 'home', 'reputation', 'other'] as const;
export const uciGuardian = ['mother', 'father', 'other'] as const;
export const uciYesNo = ['yes', 'no'] as const;
