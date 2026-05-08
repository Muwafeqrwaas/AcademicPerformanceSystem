"""FastAPI entry: loads CSV, fits full clustering pipeline at startup, serves /predict."""

from __future__ import annotations

import logging
import os
import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.pipeline import StudentClusteringPipeline

logger = logging.getLogger("uvicorn.error")

PIPE: StudentClusteringPipeline | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global PIPE
    csv_path = os.getenv("STUDENT_DATA_CSV")
    holdout = float(os.getenv("CLUSTER_HOLDOUT_FRACTION", "0"))
    try:
        PIPE = StudentClusteringPipeline(csv_path)
        PIPE.fit(holdout_fraction=holdout)
        logger.info(
            "Clustering pipeline ready: k=%s, n=%s, silhouette=%s",
            PIPE.state.optimal_k,
            PIPE.state.n_samples,
            PIPE.state.silhouette,
        )
    except Exception:
        logger.error("Failed to fit clustering pipeline:\n%s", traceback.format_exc())
        PIPE = None
    yield


app = FastAPI(title="APS — Student clustering (K-Means + FCM)", lifespan=lifespan)


class PredictIn(BaseModel):
    g1: float = Field(..., ge=0, le=20)
    g2: float = Field(..., ge=0, le=20)
    g3: float = Field(..., ge=0, le=20)
    studytime: float = Field(2, ge=1, le=4)
    failures: float = Field(0, ge=0, le=10)
    goout: float = Field(3, ge=1, le=5)
    dalc: float = Field(1, ge=1, le=5)
    walc: float = Field(1, ge=1, le=5)
    absences: float = Field(0, ge=0, le=200)


@app.get("/health")
def health():
    ready = PIPE is not None and PIPE.kmeans is not None
    return {
        "ok": ready,
        "optimalK": PIPE.state.optimal_k if PIPE else None,
        "trainingSamples": PIPE.state.n_samples if PIPE else None,
    }


@app.post("/predict")
def predict(body: PredictIn):
    if PIPE is None or PIPE.kmeans is None:
        raise HTTPException(
            status_code=503,
            detail="Clustering pipeline not available. Check STUDENT_DATA_CSV and server logs.",
        )
    try:
        return PIPE.predict_one(body.model_dump())
    except Exception as ex:
        logger.exception("predict failed")
        raise HTTPException(status_code=500, detail=str(ex)) from ex


@app.get("/pipeline-info")
def pipeline_info():
    """Human-readable mapping to the 11-step academic workflow."""
    if PIPE is None:
        return {"fitted": False}
    return {
        "fitted": True,
        "steps": [
            "1) Data collection — UCI CSV path in STUDENT_DATA_CSV",
            "2) Preprocessing — median impute, standardize",
            "3) Feature engineering — consistency, effort, social_risk",
            "4) Feature selection — drop near-constant columns",
            "5) Optional hold-out — CLUSTER_HOLDOUT_FRACTION (0..0.29)",
            "6–7) K-Means + choose k via silhouette",
            "8) Train K-Means + Fuzzy C-Means (c=k)",
            "9) Silhouette + Davies–Bouldin on training labels",
            "10) Labels from mean G3 ordering",
            "11) POST /predict assigns new students",
        ],
        "metrics": {
            "optimalK": PIPE.state.optimal_k,
            "trainingSilhouette": PIPE.state.silhouette,
            "trainingDaviesBouldin": PIPE.state.davies_bouldin,
            "trainingSampleCount": PIPE.state.n_samples,
        },
        "recentLog": PIPE.state.step_log[-15:],
    }
