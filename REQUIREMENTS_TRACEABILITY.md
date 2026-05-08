# مصفوفة تتبع المتطلبات (REQ-001 … REQ-045)

**المشروع:** Academic Performance System (ASP.NET Core + React + SQL Server).  
**تحديث الحالة:** بعد توسيع الـ API، لوحة التحكم، والواجهات (واجهات إدارية + مخططات + KPIs).

| الحالة | المعنى |
|--------|--------|
| **done** | مبرمج ويمكن تجربته في الواجهة أو عبر الـ API بشكل وظيفي واضح |
| **partial** | يوجد أساس ويحتاج إكمالاً أو تحسينات (مثلاً PDF، 2FA، تدقيق شامل) |
| **pending** | غير منفّذ حالياً |

---

## جدول المتطلبات

| REQ | اسم المتطلب (مختصر) | الحالة | أين في المشروع / ملاحظة |
|-----|---------------------|--------|--------------------------|
| REQ-001 | تسجيل حساب جديد | **done** | `AuthController.Register` + `RegisterPage` |
| REQ-002 | تسجيل الدخول | **partial** | JWT + `LoginPage` **done**؛ التحقق الثنائي 2FA **pending** |
| REQ-003 | استعادة كلمة المرور | **pending** | لم يُضف مسار البريد/SMS لـ Identity |
| REQ-004 | إدارة الصلاحيات | **partial** | `[Authorize(Roles=...)]` على معظم المسارات؛ سياسات أدق لكل مسار اختياري |
| REQ-005 | الملف الشخصي | **done** | `ProfileController` + `ProfilePage` (اسم، هاتف، صورة URL) |
| REQ-006 | تسجيل الخروج الآمن | **done** | `logout` + إزالة التخزين المحلي |
| REQ-007 | إدارة حسابات الطلاب | **partial** | CRUD للإدارة فقط؛ المعلم يطلع ويسجل/درجات؛ واجهة الطالب المقيدة بالقائمة |
| REQ-008 | إدارة حسابات المعلمين | **partial** | `TeachersController` + `TeachersPage` (يرتبط بـ `UserId` لمستخدم موجود) |
| REQ-009 | إضافة طالب جديد | **done** | `StudentsController` POST + `StudentsPage` (للإدارة) |
| REQ-010 | تعديل بيانات الطالب | **done** | `StudentsController` PUT + `StudentsPage` |
| REQ-011 | حذف بيانات طالب (أرشفة) | **done** | `IsArchived` + `StudentService.DeleteStudentAsync` |
| REQ-012 | البحث عن طالب | **done** | بحث نصي في `StudentsPage` |
| REQ-013 | تسجيل الطلاب في المواد | **done** | `EnrollmentsController` + `EnrollmentsPage` |
| REQ-014 | عرض السجل الأكاديمي | **done** | `GET .../academic-record` + `AcademicRecordPage` |
| REQ-015 | تصنيف الطلاب | **partial** | شرائح GPA في `Analytics/dashboard` + مخطط التصنيف؛ منطق إداري موسع اختياري |
| REQ-016 | إدارة المواد الدراسية | **done** | `CoursesController` CRUD + `CoursesPage` |
| REQ-017 | إنشاء اختبار جديد | **partial** | `ExamsController` CRUD؛ واجهة React للاختبارات **pending** |
| REQ-018 | إدارة بنك الأسئلة | **partial** | `QuestionsController`؛ واجهة بنك أسئلة **pending** |
| REQ-019 | جدولة الاختبارات | **partial** | `Exam.ExamDate` + CRUD؛ إشعارات جدولة تلقائية **pending** |
| REQ-020 | إدخال الدرجات | **done** | `GradesController` + `GradesPage` |
| REQ-021 | تعديل الدرجات + سجل تدقيق | **partial** | تعديل + `AuditService` عند إنشاء/تعديل/حذف درجة؛ توسيع لبقية الكيانات **pending** |
| REQ-022 | حساب المعدلات | **done** | `GpaComputationService` + استدعاء بعد الدرجات؛ `POST /api/Analytics/refresh-metrics` |
| REQ-023 | تحليل أداء الطالب | **done** | `GET .../performance` + بطاقات في `AcademicRecordPage` |
| REQ-024 | مقارنة الأداء | **done** | `GET .../compare` + قسم في `AcademicRecordPage` |
| REQ-025 | تتبع التقدم | **partial** | اتجاه زمني للأداء في `Analytics/dashboard` (gradeTrend) |
| REQ-026 | الطلاب المعرضون للخطر | **partial** | توليد تلقائي في `refresh-metrics`؛ قواعد قابلة للتوسيع |
| REQ-027 | تحليل الاتجاهات | **done** | `DashboardPage` + `/api/Analytics/dashboard` |
| REQ-028 | توزيع الدرجات بيانياً | **done** | `AnalyticsPage` + لوحة التحكم |
| REQ-029 | تقييم صعوبة الاختبارات | **partial** | `examDifficulty` في الـ dashboard (متوسط النتائج حسب الاختبار) |
| REQ-030 | توصيات مخصصة للطلاب | **partial** | توليد قواعد من الدرجات + `RecommendationsController` + زر في السجل الأكاديمي |
| REQ-031 | اقتراح موارد تعليمية | **partial** | مدمج كنوع توصية «Resource» ضمن التوليد القواعدي |
| REQ-032 | التنبؤ بالأداء المستقبلي | **done** | ML.NET + `PredictionController` + `AiInsightsPage` |
| REQ-033 | تحليل نمط التعلم | **pending** | — |
| REQ-034 | اكتشاف الغش | **pending** | — |
| REQ-035 | توليد أسئلة تلقائياً | **pending** | — |
| REQ-036 | مساعد ذكي للطلاب | **pending** | — |
| REQ-037 | تقارير أداء الطلاب (PDF/Excel) | **partial** | تصدير **CSV** عبر `ReportsController` + `ReportsPage`؛ PDF **pending** |
| REQ-038 | تقارير إحصائية | **partial** | ملخص + لوحة؛ تصدير CSV **done**؛ تقارير فترات/مدرسة أوسع **partial** |
| REQ-039 | لوحة تحكم تفاعلية | **done** | `DashboardPage` — KPIs، Area، Pie، Bar، Radar، صعوبة اختبارات |
| REQ-040 | إشعارات التنبيه | **partial** | إشعارات عند إدخال/تعديل درجة + `NotificationsController` + جرس في `MainLayout` |
| REQ-041 | تصدير التقارير | **partial** | CSV؛ PDF/طباعة متقدمة **pending** |
| REQ-042 | تشفير البيانات | **partial** | HTTPS اختياري + كلمات مرور Identity |
| REQ-043 | النسخ الاحتياطي | **pending** | لا جدولة مدمجة |
| REQ-044 | سجل العمليات | **partial** | `AuditLog` + تسجيل عند الدرجات؛ Middleware شامل **pending** |
| REQ-045 | الامتثال للمعايير | **partial** | يعتمد على الإعداد والتوثيق |

---

## ملخص سريع

| الحالة | العدد (تقريبي) |
|--------|----------------|
| **done** | 22 |
| **partial** | 20 |
| **pending** | 3 |

---

## مراجع تقنية سريعة

| الموضوع | المسار |
|---------|--------|
| واجهات المستخدم | `Frontend/src/pages/*`، `MainLayout.tsx` |
| API | `Backend/APS.API/Controllers/*` |
| لوحة التحكم والتحليلات | `AnalyticsController` (`summary`, `dashboard`, `refresh-metrics`) |
| المعدل التلقائي | `GpaComputationService.cs` |
| التنبؤ ML | `StudentPerformancePredictionService.cs` |
