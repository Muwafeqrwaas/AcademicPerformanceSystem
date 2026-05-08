# APS AI Service (FastAPI)

Unsupervised **student performance segmentation** using the same feature pipeline as the reference Kaggle notebook:

- **Features:** `Performance`, `Consistency`, `absences`, `Effort`, `Social_Risk` (from `G1`–`G3`, `studytime`, `failures`, `goout`, `Dalc`, `Walc`, `absences`).
- **Models:** `MinMaxScaler` → **K-Means** (k=3) + **Fuzzy C-Means** (primary assignment + confidence + borderline rule).
- **Outputs:** semantic cluster (`At-Risk` / `Average` / `High-Performer`), confidence, borderline flag, rule-based recommendations.

## Prerequisites

- Python 3.10+
- `student_data.csv` with UCI-style columns (at minimum those used in feature engineering).

## Local setup

```bash
cd Backend/AI_Service
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
```

### Dataset path

By default the trainer looks for:

`Backend/AI_Service/data/student_data.csv`

Copy the file from the .NET API project:

```bash
mkdir data
copy ..\APS.API\Data\student_data.csv data\student_data.csv
```

Or set `STUDENT_DATA_PATH` to an absolute path.

### Train (writes `data/artifacts/`)

```bash
set ARTIFACTS_DIR=data\artifacts
set STUDENT_DATA_PATH=data\student_data.csv
python -m app.model_trainer
```

Or after starting the API:

```bash
curl -X POST http://localhost:8000/train
```

### Run API

```bash
set PYTHONPATH=%CD%
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness + `modelReady` |
| POST | `/train` | Fit and save scaler / K-Means / FCM |
| POST | `/predict` | JSON body: `g1`, `g2`, `g3`, `studytime`, `failures`, `goout`, `dalc`, `walc`, `absences` |

Example predict:

```bash
curl -X POST http://localhost:8000/predict -H "Content-Type: application/json" -d "{\"g1\":10,\"g2\":12,\"g3\":11,\"studytime\":2,\"failures\":0,\"goout\":3,\"dalc\":1,\"walc\":1,\"absences\":4}"
```

## Docker

From repository root (see `docker-compose.yml`):

```bash
docker compose up --build ai-service
```

The image copies `student_data.csv` from `Backend/APS.API/Data/`. On **first run** the `artifacts` volume is empty — train once:

```bash
curl -X POST http://localhost:8000/train
```

Then `GET /health` should report `"modelReady": true` and `/predict` will work.

## .NET integration

Configure the API base URL (e.g. `http://localhost:8000`). The ASP.NET host calls `POST /predict` via `IAiPredictionService` / `AiPredictionService` with automatic fallback when the service is unavailable.
