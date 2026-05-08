import { useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { useTranslation } from 'react-i18next';

import { getTheme } from './theme';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import MainLayout from './components/common/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardRouter from './pages/Dashboard/DashboardRouter';
import StudentsPage from './pages/Students/StudentsPage';
import CoursesPage from './pages/Courses/CoursesPage';
import AnalyticsPage from './pages/Analytics/AnalyticsPage';
import AiInsightsPage from './pages/AiInsights/AiInsightsPage';
import GradesPage from './pages/Grades/GradesPage';
import EnrollmentsPage from './pages/Enrollments/EnrollmentsPage';
import TeachersPage from './pages/Teachers/TeachersPage';
import ProfilePage from './pages/Profile/ProfilePage';
import ReportsPage from './pages/Reports/ReportsPage';
import AcademicRecordPage from './pages/Students/AcademicRecordPage';

// Create RTL cache
const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin],
});

// Create LTR cache
const cacheLtr = createCache({
  key: 'muiltr',
});

function App() {
  const { i18n } = useTranslation();
  const direction = i18n.language === 'ar' ? 'rtl' : 'ltr';
  
  const theme = useMemo(() => getTheme('light', direction), [direction]);

  return (
    <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/dashboard" element={<DashboardRouter />} />
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/students/:studentId/record" element={<AcademicRecordPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/grades" element={<GradesPage />} />
                <Route path="/enrollments" element={<EnrollmentsPage />} />
                <Route path="/teachers" element={<TeachersPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/ai-insights" element={<AiInsightsPage />} />
              </Route>
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </CacheProvider>
  );
}

export default App;
