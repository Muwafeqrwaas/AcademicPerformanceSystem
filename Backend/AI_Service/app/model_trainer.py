"""
Train scaler + K-Means + Fuzzy C-Means on student_data.csv; persist artifacts for /predict.
Mirrors notebook: 3 clusters, semantic alignment by mean Performance per FCM cluster.
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import skfuzzy as fuzz
from sklearn.cluster import KMeans
from sklearn.preprocessing import MinMaxScaler

from app.feature_engineering import CLUSTERING_FEATURES, engineer_features, feature_matrix

logger = logging.getLogger(__name__)

N_CLUSTERS = 3
RANDOM_STATE = 42
FCM_M = 2
FCM_ERROR = 0.005
FCM_MAXITER = 1000


def train_and_save(
    csv_path: Path,
    artifacts_dir: Path,
) -> dict:
    if not csv_path.is_file():
        raise FileNotFoundError(f"Dataset not found: {csv_path}")

    artifacts_dir.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(csv_path)
    for col in ("G1", "G2", "G3", "studytime", "failures", "goout", "Dalc", "Walc", "absences"):
        if col not in df.columns:
            raise ValueError(f"Missing required column: {col}")

    df_eng = engineer_features(df)
    X = feature_matrix(df)
    n_samples, n_features = X.shape

    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)

    kmeans = KMeans(n_clusters=N_CLUSTERS, random_state=RANDOM_STATE, n_init=10)
    kmeans_labels = kmeans.fit_predict(X_scaled)

    X_fcm = np.asarray(X_scaled, dtype=np.float64).T
    cntr, u, _, _, _, _, _ = fuzz.cluster.cmeans(
        X_fcm,
        c=N_CLUSTERS,
        m=FCM_M,
        error=FCM_ERROR,
        maxiter=FCM_MAXITER,
        init=None,
        seed=RANDOM_STATE,
    )

    fcm_hard = np.argmax(u, axis=0)
    df_eng = df_eng.copy()
    df_eng["FCM_Cluster"] = fcm_hard
    cluster_means = df_eng.groupby("FCM_Cluster")["Performance"].mean().sort_values()
    ordered_raw = list(cluster_means.index.astype(int))
    if len(ordered_raw) != N_CLUSTERS:
        raise RuntimeError("FCM produced unexpected cluster count")

    semantic_for_raw: list[int] = [0, 0, 0]
    for semantic, raw in enumerate(ordered_raw):
        semantic_for_raw[raw] = semantic

    ordered_fcm_indices = ordered_raw

    joblib.dump(scaler, artifacts_dir / "scaler.joblib")
    joblib.dump(kmeans, artifacts_dir / "kmeans.joblib")
    joblib.dump(cntr, artifacts_dir / "fcm_cntr.joblib")

    meta = {
        "clusteringFeatures": CLUSTERING_FEATURES,
        "semanticForRawFcmCluster": semantic_for_raw,
        "orderedFcmIndicesLowToHighPerf": ordered_fcm_indices,
        "nClusters": N_CLUSTERS,
        "nFeatures": n_features,
        "randomState": RANDOM_STATE,
        "fcmM": FCM_M,
        "trainRows": int(n_samples),
    }
    (artifacts_dir / "metadata.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    logger.info(
        "Training complete: rows=%s, kmeans silhouette-ready, fcm cntr shape=%s",
        n_samples,
        cntr.shape,
    )

    return {
        "rows": n_samples,
        "kmeansInertia": float(kmeans.inertia_),
        "fcmCentersShape": list(cntr.shape),
        "artifactsDir": str(artifacts_dir.resolve()),
    }


def default_csv_path() -> Path:
    env = os.environ.get("STUDENT_DATA_PATH")
    if env:
        return Path(env)
    here = Path(__file__).resolve().parent.parent  # AI_Service root
    local = here / "data" / "student_data.csv"
    sibling_api = here.parent / "APS.API" / "Data" / "student_data.csv"
    if local.is_file():
        return local
    if sibling_api.is_file():
        return sibling_api
    return local


def default_artifacts_dir() -> Path:
    env = os.environ.get("ARTIFACTS_DIR")
    if env:
        return Path(env)
    return Path(__file__).resolve().parent.parent / "data" / "artifacts"


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    out = train_and_save(default_csv_path(), default_artifacts_dir())
    print(json.dumps(out, indent=2))
