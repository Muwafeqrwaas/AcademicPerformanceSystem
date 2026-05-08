# خدمة التجميع (مسار التعلم غير المشرف)

هذه الخدمة تنفّذ المسار الذي وصفته (جمع → معالجة → ميزات → اختيار k → K-Means + FCM → تقييم → تفسير → نشر عبر API).

## التشغيل السريع

من مجلد `MlClusteringService`:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

تأكد أن `student_data.csv` موجود هنا (أو عيّن المسار):

```bash
set STUDENT_DATA_CSV=C:\path\to\student_data.csv
```

اختياري — جزء صغير للتحقق أثناء البحث عن k:

```bash
set CLUSTER_HOLDOUT_FRACTION=0.1
```

## الربط مع ASP.NET

في `appsettings`:

```json
"AiService": { "BaseUrl": "http://localhost:8000/" }
```

الـ API ينادي `POST /predict` بنفس شكل `StudentClusterFeaturesDto`.

## نقاط التحقق

- `GET /health` — هل اكتمل التدريب؟
- `GET /pipeline-info` — ملخص الخطوات 1–11 ومقاييس silhouette وDavies–Bouldin

## ملاحظات

- **تنبؤ G3 (ML.NET)** يبقى منفصلاً في الـ Backend؛ هذا المجلد خاص **بالتجميع** فقط.
- مسار **الانحدار المشرف** (FastTree على CSV) لا يزال في `StudentPerformancePredictionService.cs`.
