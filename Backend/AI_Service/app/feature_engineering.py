"""Feature engineering aligned with Kaggle notebook (K-Means + Fuzzy C-Means)."""

from __future__ import annotations

import numpy as np
import pandas as pd

CLUSTERING_FEATURES: list[str] = [
    "Performance",
    "Consistency",
    "absences",
    "Effort",
    "Social_Risk",
]


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["Performance"] = out[["G1", "G2", "G3"]].mean(axis=1)
    out["Consistency"] = out[["G1", "G2", "G3"]].std(axis=1).fillna(0.0)
    out["Effort"] = out["studytime"] / (1 + out["failures"])
    out["Social_Risk"] = out["goout"] + out["Dalc"] + out["Walc"]
    return out


def feature_matrix(df: pd.DataFrame) -> np.ndarray:
    """Shape (n_samples, 5) in CLUSTERING_FEATURES order."""
    eng = engineer_features(df)
    return eng[CLUSTERING_FEATURES].to_numpy(dtype=np.float64)


def row_from_inputs(
    g1: float,
    g2: float,
    g3: float,
    studytime: float,
    failures: float,
    goout: float,
    dalc: float,
    walc: float,
    absences: float,
) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "G1": g1,
                "G2": g2,
                "G3": g3,
                "studytime": studytime,
                "failures": failures,
                "goout": goout,
                "Dalc": dalc,
                "Walc": walc,
                "absences": absences,
            }
        ]
    )
