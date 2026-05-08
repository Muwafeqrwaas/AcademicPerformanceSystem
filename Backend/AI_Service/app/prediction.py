"""Load artifacts and run single-student cluster prediction."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import skfuzzy as fuzz
from sklearn.cluster import KMeans
from sklearn.preprocessing import MinMaxScaler

from app.feature_engineering import engineer_features, row_from_inputs
from app.recommendations import build_recommendations

logger = logging.getLogger(__name__)

DELTA_THRESHOLD = 0.15
CONFIDENCE_THRESHOLD = 0.60
SEMANTIC_LABELS = ("At-Risk", "Average", "High-Performer")


class ArtifactBundle:
    def __init__(self, artifacts_dir: Path) -> None:
        self.artifacts_dir = artifacts_dir
        self.scaler: MinMaxScaler | None = None
        self.kmeans: KMeans | None = None
        self.fcm_cntr: np.ndarray | None = None
        self.semantic_for_raw: list[int] = []
        self.ordered_fcm_indices: list[int] = []

    def load(self) -> None:
        scaler_path = self.artifacts_dir / "scaler.joblib"
        if not scaler_path.is_file():
            raise FileNotFoundError(f"Missing scaler at {scaler_path}")
        self.scaler = joblib.load(scaler_path)
        self.kmeans = joblib.load(self.artifacts_dir / "kmeans.joblib")
        self.fcm_cntr = joblib.load(self.artifacts_dir / "fcm_cntr.joblib")
        meta = json.loads((self.artifacts_dir / "metadata.json").read_text(encoding="utf-8"))
        self.semantic_for_raw = [int(x) for x in meta["semanticForRawFcmCluster"]]
        self.ordered_fcm_indices = [int(x) for x in meta["orderedFcmIndicesLowToHighPerf"]]

    @property
    def ready(self) -> bool:
        return (
            self.scaler is not None
            and self.kmeans is not None
            and self.fcm_cntr is not None
            and len(self.semantic_for_raw) == 3
        )

    def predict_one(
        self,
        g1: float,
        g2: float,
        g3: float,
        studytime: float,
        failures: float,
        goout: float,
        dalc: float,
        walc: float,
        absences: float,
    ) -> dict[str, Any]:
        if not self.ready:
            raise RuntimeError("Artifacts not loaded")

        row_df = row_from_inputs(g1, g2, g3, studytime, failures, goout, dalc, walc, absences)
        eng = engineer_features(row_df)
        X = eng[
            ["Performance", "Consistency", "absences", "Effort", "Social_Risk"]
        ].to_numpy(dtype=np.float64)

        X_scaled = self.scaler.transform(X)
        km_id = int(self.kmeans.predict(X_scaled)[0])

        x_fcm = np.asarray(X_scaled, dtype=np.float64).T
        u, _, _, _, _, _ = fuzz.cluster.cmeans_predict(
            x_fcm,
            self.fcm_cntr,
            m=2,
            error=0.005,
            maxiter=1000,
        )

        raw = int(np.argmax(u[:, 0]))
        semantic = int(self.semantic_for_raw[raw])
        label = SEMANTIC_LABELS[semantic]

        ordered = np.array([float(u[i, 0]) for i in self.ordered_fcm_indices])
        confidence = float(np.max(ordered))
        sorted_probs = np.sort(ordered)
        prob_diff = float(sorted_probs[-1] - sorted_probs[-2])
        is_borderline = (confidence < CONFIDENCE_THRESHOLD) or (prob_diff < DELTA_THRESHOLD)

        feat_row = {
            "performance": float(eng["Performance"].iloc[0]),
            "consistency": float(eng["Consistency"].iloc[0]),
            "absences": float(absences),
            "effort": float(eng["Effort"].iloc[0]),
            "socialRisk": float(eng["Social_Risk"].iloc[0]),
        }
        recs = build_recommendations(
            {
                **feat_row,
                "Consistency": feat_row["consistency"],
                "Social_Risk": feat_row["socialRisk"],
                "Effort": feat_row["effort"],
                "absences": feat_row["absences"],
            },
            is_borderline,
        )

        return {
            "clusterLabel": label,
            "clusterId": semantic,
            "confidence": confidence,
            "isBorderline": is_borderline,
            "kmeansClusterId": km_id,
            "fcmRawClusterId": raw,
            "recommendations": recs,
            "engineeredFeatures": feat_row,
            "source": "fuzzy_pipeline",
        }


_bundle: ArtifactBundle | None = None


def get_bundle(artifacts_dir: Path) -> ArtifactBundle:
    global _bundle
    if _bundle is None or _bundle.artifacts_dir != artifacts_dir:
        b = ArtifactBundle(artifacts_dir)
        b.load()
        _bundle = b
    elif not _bundle.ready:
        _bundle.load()
    return _bundle


def reload_bundle(artifacts_dir: Path) -> ArtifactBundle:
    global _bundle
    _bundle = ArtifactBundle(artifacts_dir)
    _bundle.load()
    return _bundle
