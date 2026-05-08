"""
Unsupervised student segmentation pipeline aligned with academic workflow:

  1. Data collection    — load UCI-style CSV (or configured path)
  2. Preprocessing       — binary encoding, median imputation, standardization
  3. Feature engineering — consistency, effort, social_risk scores
  4. Feature selection   — drop near-constant columns (low variance)
  5. Train/held-out      — optional small hold-out for sanity (default: fit on all for demo)
  6. Model selection     — K-Means + Fuzzy C-Means (skfuzzy)
  7. Choose k / c        — maximize silhouette on k in [2, k_max]
  8. Training            — fit scaler + KMeans; FCM centers on scaled data
  9. Evaluation          — silhouette, Davies–Bouldin (training set)
 10. Interpretation       — order clusters by mean G3 → human-readable labels
 11. Deployment           — expose predict() for single-student assignment via FastAPI
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import Any

import numpy as np
import pandas as pd
import skfuzzy as fuzz
from sklearn.cluster import KMeans
from sklearn.impute import SimpleImputer
from sklearn.metrics import davies_bouldin_score, silhouette_score
from sklearn.preprocessing import StandardScaler


@dataclass
class PipelineState:
    step_log: list[str] = field(default_factory=list)
    optimal_k: int = 3
    n_samples: int = 0
    n_features_after_selection: int = 0
    silhouette: float | None = None
    davies_bouldin: float | None = None
    holdout_fraction: float = 0.0


class StudentClusteringPipeline:
    """Batch-fit on CSV; online `predict_one` assigns a new row to clusters."""

    BASE_COLS = ["g1", "g2", "g3", "studytime", "failures", "goout", "dalc", "walc", "absences"]
    BINARY_COLS = [
        "schoolsup",
        "famsup",
        "paid",
        "activities",
        "nursery",
        "higher",
        "internet",
        "romantic",
    ]

    def __init__(self, csv_path: str | None = None):
        self._csv_path = csv_path or os.getenv(
            "STUDENT_DATA_CSV",
            os.path.join(os.path.dirname(__file__), "..", "student_data.csv"),
        )
        self._csv_path = os.path.abspath(self._csv_path)
        self.imputer = SimpleImputer(strategy="median")
        self.scaler = StandardScaler()
        self.kmeans: KMeans | None = None
        self._fcm_cntr: np.ndarray | None = None  # shape (k, n_features)
        self._feature_names: list[str] = []
        self._cluster_label_by_id: dict[int, str] = {}
        self.state = PipelineState()
        self._X_train: np.ndarray | None = None  # scaled training matrix

    def _log(self, msg: str) -> None:
        self.state.step_log.append(msg)

    def _load_frame(self) -> pd.DataFrame:
        self._log(f"1) Data collection: loading CSV from {self._csv_path}")
        if not os.path.isfile(self._csv_path):
            raise FileNotFoundError(
                f"student_data.csv not found at {self._csv_path}. "
                "Set STUDENT_DATA_CSV or place student_data.csv next to the service."
            )
        df = pd.read_csv(self._csv_path)
        df.columns = [c.strip().lower() for c in df.columns]
        for c in self.BINARY_COLS:
            if c in df.columns:
                df[c] = df[c].map({"yes": 1, "no": 0, "Yes": 1, "No": 0}).fillna(0)
        missing = [c for c in self.BASE_COLS if c not in df.columns]
        if missing:
            raise ValueError(f"CSV missing required columns: {missing}")
        return df

    def _engineer_features(self, df: pd.DataFrame) -> pd.DataFrame:
        out = df[self.BASE_COLS].copy().astype(float)
        g = out[["g1", "g2", "g3"]].values
        # Consistency: lower std across periods → higher value (0..1)
        std = np.std(g, axis=1)
        out["consistency"] = np.clip(1.0 - std / 10.0, 0, 1)
        out["effort"] = np.clip(out["studytime"] / 4.0, 0, 1)
        out["social_risk"] = np.clip(
            (out["goout"] + out["dalc"] + out["walc"]) / 15.0, 0, 1
        )
        return out

    @staticmethod
    def _variance_selection(X: pd.DataFrame, min_var: float = 1e-6) -> pd.DataFrame:
        keep = [c for c in X.columns if X[c].var(skipna=True) >= min_var]
        return X[keep]

    def fit(self, holdout_fraction: float = 0.0, k_max: int = 8, random_state: int = 42) -> None:
        self.state = PipelineState(holdout_fraction=holdout_fraction)
        df = self._load_frame()
        self._log("2) Preprocessing: median imputation + standardization (after engineering)")
        X = self._engineer_features(df)
        self._log(
            "3) Feature engineering: consistency (G1–G3 stability), effort (studytime), social_risk (goout+dalc+walc)"
        )
        X = self._variance_selection(X)
        self._log("4) Feature selection: dropped near-constant columns if any")
        self._feature_names = list(X.columns)
        self.state.n_features_after_selection = X.shape[1]

        X_raw = X.values.astype(float)
        self.state.n_samples = X_raw.shape[0]
        if self.state.n_samples < 10:
            raise ValueError("Need at least ~10 rows to fit a stable clustering pipeline.")

        # Optional tiny hold-out (step 5) — only for logging; scaler still fit on all for demo parity
        if 0 < holdout_fraction < 0.3:
            rng = np.random.default_rng(random_state)
            mask = rng.random(X_raw.shape[0]) > holdout_fraction
            X_fit = X_raw[mask]
            self._log(
                f"5) Hold-out: using {100 * (1 - holdout_fraction):.0f}% of rows for k-search & fitting (demo)"
            )
        else:
            X_fit = X_raw
            self._log(
                "5) Unsupervised split: using full dataset for fitting (typical for clustering demos)"
            )

        X_imp = self.imputer.fit_transform(X_fit)
        Xs = self.scaler.fit_transform(X_imp)
        self._X_train = Xs

        # 6–7) k selection via silhouette
        self._log("6–7) Model / k selection: search k in [2, k_max] using silhouette (K-Means)")
        k_hi = min(k_max, Xs.shape[0] - 1, 8)
        best_k, best_sil = 2, -1.0
        for k in range(2, k_hi + 1):
            km = KMeans(n_clusters=k, random_state=random_state, n_init=10)
            labels = km.fit_predict(Xs)
            if len(np.unique(labels)) < 2:
                continue
            sil = float(silhouette_score(Xs, labels))
            if sil > best_sil:
                best_sil, best_k = sil, k
        self.state.optimal_k = best_k
        self.state.silhouette = best_sil

        # 8) Train final K-Means
        self._log(f"8) Training: K-Means with k={best_k}")
        self.kmeans = KMeans(n_clusters=best_k, random_state=random_state, n_init=20)
        labels_train = self.kmeans.fit_predict(Xs)

        # FCM on transposed data: shape (n_features, n_samples)
        self._log("8) Training: Fuzzy C-Means (same c=k) for soft membership")
        cntr, _, _, _, _, _, _ = fuzz.cluster.cmeans(
            Xs.T,
            c=best_k,
            m=2.0,
            error=0.005,
            maxiter=1000,
            init=None,
        )
        self._fcm_cntr = np.asarray(cntr)

        # 9) Evaluation
        db = float(davies_bouldin_score(Xs, labels_train))
        self.state.davies_bouldin = db
        self._log(
            f"9) Evaluation: silhouette≈{best_sil:.3f}, Davies–Bouldin≈{db:.3f} (on training assignment)"
        )

        # 10) Interpretation — rank clusters by mean G3 (column index in engineered frame)
        g3_idx = self._feature_names.index("g3")
        means = []
        for cid in range(best_k):
            m = float(X_fit[labels_train == cid, g3_idx].mean())
            means.append((cid, m))
        means.sort(key=lambda x: x[1])
        templates = [
            "At-risk / needs support",
            "Developing",
            "Typical",
            "Comfortable",
            "Strong",
            "High-performing",
        ]
        self._cluster_label_by_id = {}
        for rank, (cid, _) in enumerate(means):
            lbl = templates[min(rank, len(templates) - 1)] if best_k <= len(templates) else f"Tier {rank + 1}"
            self._cluster_label_by_id[cid] = lbl
        self._log(f"10) Interpretation: cluster labels ordered by mean G3 → {self._cluster_label_by_id}")

        self._log("11) Deployment: pipeline ready — use POST /predict for online assignment")

    def _row_to_features(
        self, row: dict[str, float]
    ) -> tuple[np.ndarray, dict[str, float]]:
        g1, g2, g3 = float(row["g1"]), float(row["g2"]), float(row["g3"])
        st = float(row.get("studytime", 2))
        fl = float(row.get("failures", 0))
        go = float(row.get("goout", 3))
        da = float(row.get("dalc", 1))
        wa = float(row.get("walc", 1))
        ab = float(row.get("absences", 0))
        std = float(np.std([g1, g2, g3]))
        consistency = float(np.clip(1.0 - std / 10.0, 0, 1))
        effort = float(np.clip(st / 4.0, 0, 1))
        social_risk = float(np.clip((go + da + wa) / 15.0, 0, 1))
        full: dict[str, float] = {
            "g1": g1,
            "g2": g2,
            "g3": g3,
            "studytime": st,
            "failures": fl,
            "goout": go,
            "dalc": da,
            "walc": wa,
            "absences": ab,
            "consistency": consistency,
            "effort": effort,
            "social_risk": social_risk,
        }
        vec = np.array([full[c] for c in self._feature_names], dtype=float)
        display_eng = {
            "consistency": consistency,
            "effort": effort,
            "socialRisk": social_risk,
        }
        return vec, display_eng

    def _soft_membership(self, x_scaled: np.ndarray) -> np.ndarray:
        """Rough fuzzy membership from distances to FCM centers (m=2)."""
        assert self._fcm_cntr is not None
        d = np.linalg.norm(self._fcm_cntr - x_scaled, axis=1)
        d = np.maximum(d, 1e-8)
        p = d ** -2
        return p / p.sum()

    def predict_one(self, body: dict[str, Any]) -> dict[str, Any]:
        if self.kmeans is None or self._fcm_cntr is None:
            raise RuntimeError("Pipeline not fitted. Call fit() at startup.")

        x, engineered = self._row_to_features(body)
        x_imp = self.imputer.transform(x.reshape(1, -1))
        xs = self.scaler.transform(x_imp).ravel()

        kid = int(self.kmeans.predict(xs.reshape(1, -1))[0])
        u = self._soft_membership(xs)
        fcm_id = int(np.argmax(u))
        confidence = float(np.max(u))
        sorted_u = np.sort(u)
        borderline = bool(sorted_u[-1] - sorted_u[-2] < 0.15)

        label = self._cluster_label_by_id.get(kid, f"Cluster {kid}")
        recs = self._recommendations(kid, body, borderline)

        return {
            "clusterLabel": label,
            "clusterId": kid,
            "confidence": confidence,
            "isBorderline": borderline,
            "kmeansClusterId": kid,
            "fcmRawClusterId": fcm_id,
            "recommendations": recs,
            "engineeredFeatures": {k: round(v, 4) for k, v in engineered.items()},
            "source": "python-clustering-pipeline-v1",
            "optimalK": self.state.optimal_k,
            "trainingSampleCount": self.state.n_samples,
            "trainingSilhouette": self.state.silhouette,
            "trainingDaviesBouldin": self.state.davies_bouldin,
            "pipelineStepSummary": self.state.step_log[-12:],
        }

    def _recommendations(self, cluster_id: int, body: dict[str, float], borderline: bool) -> list[str]:
        g3 = float(body.get("g3", 0))
        failures = float(body.get("failures", 0))
        out: list[str] = []
        if borderline:
            out.append(
                "Rough–fuzzy borderline: profile sits between clusters — monitor grades and attendance closely."
            )
        if g3 < 12:
            out.append("Prioritize foundational review; short daily study blocks beat rare long sessions.")
        elif g3 >= 15:
            out.append("Maintain momentum with stretch problems or peer teaching to consolidate learning.")
        if failures > 0:
            out.append("Address past failures with targeted remediation before the next assessment window.")
        if not out:
            out.append("Profile is stable; keep current habits and track absences.")
        out.append(f"Assigned segment ({self._cluster_label_by_id.get(cluster_id, 'cluster')}): see dashboard for resources.")
        return out
