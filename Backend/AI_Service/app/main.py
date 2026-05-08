"""FastAPI microservice: Fuzzy C-Means + K-Means clustering (student performance segments)."""

from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.model_trainer import default_artifacts_dir, default_csv_path, train_and_save
from app.prediction import get_bundle, reload_bundle

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def artifacts_dir() -> Path:
    return Path(os.environ.get("ARTIFACTS_DIR", str(default_artifacts_dir())))


def csv_path() -> Path:
    return Path(os.environ.get("STUDENT_DATA_PATH", str(default_csv_path())))


def model_ready() -> bool:
    ad = artifacts_dir()
    names = ("scaler.joblib", "kmeans.joblib", "fcm_cntr.joblib", "metadata.json")
    return all((ad / n).is_file() for n in names)


app = FastAPI(title="APS AI Clustering Service", version="1.0.0")


class PredictRequest(BaseModel):
    g1: float = Field(..., ge=0, le=20, description="First period grade")
    g2: float = Field(..., ge=0, le=20, description="Second period grade")
    g3: float = Field(..., ge=0, le=20, description="Third period grade")
    studytime: float = Field(2, ge=1, le=4, description="Weekly study time (1-4)")
    failures: float = Field(0, ge=0, le=4, description="Past class failures")
    goout: float = Field(3, ge=1, le=5, description="Going out with friends")
    dalc: float = Field(1, ge=1, le=5, description="Workday alcohol consumption")
    walc: float = Field(1, ge=1, le=5, description="Weekend alcohol consumption")
    absences: float = Field(0, ge=0, le=93, description="Number of absences")


class TrainResponse(BaseModel):
    rows: int
    kmeansInertia: float
    fcmCentersShape: list[int]
    artifactsDir: str


@app.get("/health")
def health() -> dict:
    ready = model_ready()
    return {
        "status": "ok",
        "modelReady": ready,
        "artifactsDir": str(artifacts_dir().resolve()),
    }


@app.post("/train", response_model=TrainResponse)
def train() -> TrainResponse:
    """Fit scaler, K-Means, and FCM on student_data.csv; persist artifacts."""
    try:
        out = train_and_save(csv_path(), artifacts_dir())
        reload_bundle(artifacts_dir())
    except FileNotFoundError as e:
        logger.error("Train failed: %s", e)
        raise HTTPException(status_code=400, detail=str(e)) from e
    except Exception as e:
        logger.exception("Train failed")
        raise HTTPException(status_code=500, detail=str(e)) from e

    return TrainResponse(
        rows=out["rows"],
        kmeansInertia=out["kmeansInertia"],
        fcmCentersShape=out["fcmCentersShape"],
        artifactsDir=out["artifactsDir"],
    )


@app.post("/predict")
def predict(body: PredictRequest) -> dict:
    if not model_ready():
        raise HTTPException(
            status_code=503,
            detail="Model not trained. Call POST /train first or mount artifacts.",
        )
    try:
        bundle = get_bundle(artifacts_dir())
        return bundle.predict_one(
            body.g1,
            body.g2,
            body.g3,
            body.studytime,
            body.failures,
            body.goout,
            body.dalc,
            body.walc,
            body.absences,
        )
    except FileNotFoundError as e:
        logger.error("Predict artifacts missing: %s", e)
        raise HTTPException(status_code=503, detail=str(e)) from e
    except Exception as e:
        logger.exception("Predict failed")
        raise HTTPException(status_code=500, detail=str(e)) from e
