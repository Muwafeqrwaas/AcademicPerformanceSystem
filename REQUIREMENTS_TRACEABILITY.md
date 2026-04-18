# مصفوفة تتبع المتطلبات (REQ-001 … REQ-045)

**المشروع:** Academic Performance System (ASP.NET Core + React + SQL Server).  
**تحديث الحالة:** وفق الكود الحالي في المستودع (واجهات + API + نماذج بيانات).

| الحالة | المعنى |
|--------|--------|
| **done** | مبرمج ويمكن تجربته في الواجهة أو عبر الـ API بشكل وظيفي واضح |
| **partial** | يوجد أساس (كيان / endpoint / صفحة جزئية) ويحتاج إكمالاً ليطابق الوصف الكامل للمتطلب |
| **pending** | غير منفّذ حالياً |

---

## جدول المتطلبات

| REQ | اسم المتطلب (مختصر) | الحالة | أين في المشروع / ملاحظة |
|-----|---------------------|--------|--------------------------|
| REQ-001 | تسجيل حساب جديد | **done** | `AuthController.Register` + `RegisterPage` + تحقق كلمة المرور ورسائل الخطأ |
| REQ-002 | تسجيل الدخول | **partial** | JWT + `LoginPage` **done**؛ خيار التحقق الثنائي (2FA) **pending** |
| REQ-003 | استعادة كلمة المرور | **pending** | لم يُضف مسار البريد/SMS لـ Identity |
| REQ-004 | إدارة الصلاحيات | **partial** | `User.Role` + مطالبة JWT؛ سياسات `[Authorize(Roles=...)]` لكل مسار **pending** |
| REQ-005 | الملف الشخصي | **pending** | حقول `User`/`ProfilePictureUrl`؛ لا صفحة تعديل ملف شخصي بعد |
| REQ-006 | تسجيل الخروج الآمن | **done** | `logout` + إزالة التخزين المحلي + JWT لا يُخزّن في كوكي httpOnly (تحسين اختياري لاحقاً) |
| REQ-007 | إدارة حسابات الطلاب | **partial** | CRUD طالب للمستخدم المسجّل؛ واجهة إدارية مخصصة «للإدارة فقط» **partial** |
| REQ-008 | إدارة حسابات المعلمين | **partial** | كيان `Teacher`؛ لا `TeachersController` / واجهة إدارة معلمين |
| REQ-009 | إضافة طالب جديد | **done** | `StudentsController` POST + `StudentsPage` |
| REQ-010 | تعديل بيانات الطالب | **done** | `StudentsController` PUT + `StudentsPage` |
| REQ-011 | حذف بيانات طالب (أرشفة) | **done** | `IsArchived` + `StudentService.DeleteStudentAsync` |
| REQ-012 | البحث عن طالب | **done** | بحث نصي في `StudentsPage` (اسم / رقم) |
| REQ-013 | تسجيل الطلاب في المواد | **partial** | كيان `Enrollment`؛ لا واجهة/API لتسجيل المواد |
| REQ-014 | عرض السجل الأكاديمي | **partial** | `Grade`/`Enrollment`؛ لا صفحة سجل أكاديمي مخصصة |
| REQ-015 | تصنيف الطلاب | **pending** | لا شاشة/منطق تصنيف حسب معدل/فصل |
| REQ-016 | إدارة المواد الدراسية | **partial** | `GET /api/Courses` + `CoursesPage`؛ إضافة/تعديل/حذف مادة **pending** |
| REQ-017 | إنشاء اختبار جديد | **partial** | كيان `Exam`؛ لا CRUD اختبارات |
| REQ-018 | إدارة بنك الأسئلة | **partial** | كيان `Question`؛ لا واجهة بنك أسئلة |
| REQ-019 | جدولة الاختبارات | **partial** | `Exam.ExamDate` في النموذج؛ لا جدولة + إشعارات |
| REQ-020 | إدخال الدرجات | **partial** | كيان `Grade`؛ لا واجهة إدخال درجات |
| REQ-021 | تعديل الدرجات + سجل تدقيق | **partial** | كيان `Grade`؛ تعديل مسجّل **pending** |
| REQ-022 | حساب المعدلات | **partial** | كيان `GPA_Record`؛ لا حساب تلقائي من الدرجات |
| REQ-023 | تحليل أداء الطالب | **pending** | لا تحليل لكل مادة ونقاط قوة/ضعف |
| REQ-024 | مقارنة الأداء | **pending** | لا مقارنة بمتوسط الفصل/دفعة |
| REQ-025 | تتبع التقدم | **pending** | لا مخطط زمني لأداء الطالب |
| REQ-026 | الطلاب المعرضون للخطر | **partial** | كيان `RiskAssessment` + عدّ في `Analytics/summary`؛ لا توليد تلقائي للمخاطر |
| REQ-027 | تحليل الاتجاهات | **partial** | `AnalyticsPage` + ملخص؛ اتجاهات موسعة **pending** |
| REQ-028 | توزيع الدرجات بيانياً | **done** | `AnalyticsPage` + BarChart من `gradeDistribution` |
| REQ-029 | تقييم صعوبة الاختبارات | **pending** | — |
| REQ-030 | توصيات مخصصة للطلاب | **partial** | كيان `AIRecommendation`؛ لا واجهة توصيات |
| REQ-031 | اقتراح موارد تعليمية | **pending** | — |
| REQ-032 | التنبؤ بالأداء المستقبلي | **done** | ML.NET + `PredictionController` + `AiInsightsPage` + `student_data.csv` |
| REQ-033 | تحليل نمط التعلم | **pending** | — |
| REQ-034 | اكتشاف الغش | **pending** | — |
| REQ-035 | توليد أسئلة تلقائياً | **pending** | — |
| REQ-036 | مساعد ذكي للطلاب | **pending** | — |
| REQ-037 | تقارير أداء الطلاب (PDF/Excel) | **pending** | — |
| REQ-038 | تقارير إحصائية | **partial** | `GET /api/Analytics/summary`؛ تقارير شاملة قابلة للتصدير **pending** |
| REQ-039 | لوحة تحكم تفاعلية | **done** | `DashboardPage` + مؤشرات + تخطيط متجاوب |
| REQ-040 | إشعارات التنبيه | **partial** | كيان `Notification`؛ لا إشعارات عند تحديث الدرجات ولا واجهة إشعارات |
| REQ-041 | تصدير التقارير | **pending** | — |
| REQ-042 | تشفير البيانات | **partial** | HTTPS في التطوير + تشفير كلمات المرور (Identity)؛ سياسات تخزين أعمق **pending** |
| REQ-043 | النسخ الاحتياطي | **pending** | لا سكربت/جدولة نسخ احتياطي مدمجة |
| REQ-044 | سجل العمليات | **partial** | جدول `AuditLog`؛ لا تسجيل تلقائي من الـ API |
| REQ-045 | الامتثال للمعايير | **partial** | يعتمد على التوثيق والإعداد؛ لا وحدة امتثال منفصلة |

---

## ملخص سريع

| الحالة | العدد |
|--------|-------|
| **done** | 9 |
| **partial** | 21 |
| **pending** | 15 |

> **ملاحظة:** REQ-002 يُحسب **partial** لأن وصف المتطلب يتضمن التحقق الثنائي؛ باقي تسجيل الدخول **منجَز**.

---

## مراجع تقنية سريعة

| الموضوع | المسار |
|---------|--------|
| واجهات المستخدم الرئيسية | `Frontend/src/pages/*`، `Frontend/src/components/common/MainLayout.tsx` |
| API | `Backend/APS.API/Controllers/*` |
| التنبؤ ML | `Backend/APS.Infrastructure/MachineLearning/StudentPerformancePredictionService.cs` |
| بيانات التدريب | `Backend/APS.API/Data/student_data.csv` |
