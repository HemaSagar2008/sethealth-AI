"""Train and evaluate the SetHealth AI Type 2 Diabetes screening model.

Dataset: Public Pima Indians Diabetes dataset (NIDDK / UCI public benchmark).
Model: Logistic Regression with median imputation, standard scaling, and
       cross-validated sigmoid probability calibration.

Important clinical note:
- Outputs are statistical risk estimates, NOT medical diagnoses.
- Special priority is given to RECALL (sensitivity) to reduce missed high-risk cases.
- Thresholds are derived directly from out-of-fold validation ROC/precision-recall
  analysis rather than arbitrary hardcoded guesses, and saved to metrics.json.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT_DIR = Path(__file__).resolve().parent
DATA_PATH = ROOT_DIR / "data" / "pima-indians-diabetes.csv"
ARTIFACTS_DIR = ROOT_DIR / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "diabetes_logreg_calibrated.joblib"
BASE_PIPELINE_PATH = ARTIFACTS_DIR / "diabetes_logreg_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"

FEATURE_COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
]

# Medically impossible zero values in the Pima dataset represent missing measurements
ZERO_AS_MISSING_COLS = [
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
]


def load_dataset(path: Path) -> tuple[pd.DataFrame, pd.Series]:
    if not path.exists():
        raise FileNotFoundError(
            f"Public dataset not found at {path}. Download Pima Indians Diabetes CSV first."
        )
    df = pd.read_csv(path, header=None, names=FEATURE_COLUMNS + ["Outcome"])
    X = df[FEATURE_COLUMNS].copy()
    for col in ZERO_AS_MISSING_COLS:
        X[col] = X[col].replace(0, np.nan)
    y = df["Outcome"].astype(int)
    return X, y


def select_recall_thresholds(y_true: np.ndarray, probs: np.ndarray) -> tuple[float, float]:
    """Derive low/medium and medium/high thresholds strictly from CV validation probabilities.

    - low_medium_threshold: highest threshold achieving >= 90% recall (sensitivity)
      so very few positive cases fall into the 'low' tier.
    - medium_high_threshold: threshold balancing high-risk recall >= 70% with better precision.
    """
    fpr, tpr, thresholds = roc_curve(y_true, probs)

    # Exclude inf first threshold from roc_curve
    valid = np.isfinite(thresholds)
    tpr_v = tpr[valid]
    fpr_v = fpr[valid]
    thr_v = thresholds[valid]

    # Low/Medium boundary: recall >= 0.90 (maximize threshold / specificity while keeping >=90% sensitivity)
    low_candidates = thr_v[tpr_v >= 0.90]
    low_med = float(low_candidates.max()) if len(low_candidates) > 0 else float(np.quantile(probs, 0.35))

    # Medium/High boundary: Youden's J among thresholds with recall >= 0.70 (recall-weighted screening)
    high_mask = tpr_v >= 0.70
    if np.any(high_mask):
        j_scores = tpr_v[high_mask] - fpr_v[high_mask]
        best_idx = int(np.argmax(j_scores))
        med_high = float(thr_v[high_mask][best_idx])
    else:
        med_high = float(np.quantile(probs, 0.65))

    # Guarantee sensible ordering
    if med_high <= low_med:
        med_high = float(min(0.95, low_med + 0.15))

    return round(low_med, 4), round(med_high, 4)


def main() -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    X, y = load_dataset(DATA_PATH)

    missing_summary = {
        col: int(X[col].isna().sum()) for col in FEATURE_COLUMNS if X[col].isna().sum() > 0
    }
    feature_medians = {
        col: round(float(X[col].median()), 4) for col in FEATURE_COLUMNS
    }

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Base Logistic Regression pipeline with balanced class weighting for recall importance
    base_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            (
                "classifier",
                LogisticRegression(
                    max_iter=1000,
                    class_weight="balanced",
                    C=0.5,
                    random_state=42,
                ),
            ),
        ]
    )

    # Calibrated probabilities via stratified 5-fold sigmoid calibration
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    calibrated_model = CalibratedClassifierCV(
        estimator=base_pipeline,
        method="sigmoid",
        cv=cv,
    )

    # Out-of-fold probabilities on training set to select thresholds without test leakage
    oof_probs = cross_val_predict(
        calibrated_model,
        X_train,
        y_train,
        cv=cv,
        method="predict_proba",
    )[:, 1]

    low_med_thr, med_high_thr = select_recall_thresholds(y_train.to_numpy(), oof_probs)

    # Fit final models on full training set
    base_pipeline.fit(X_train, y_train)
    calibrated_model.fit(X_train, y_train)

    # Evaluate on held-out test set
    test_probs = calibrated_model.predict_proba(X_test)[:, 1]

    def evaluate_at(threshold: float) -> dict:
        preds = (test_probs >= threshold).astype(int)
        cm = confusion_matrix(y_test, preds)
        return {
            "threshold": round(float(threshold), 4),
            "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, preds, zero_division=0)), 4),
            "confusion_matrix": {
                "tn": int(cm[0, 0]),
                "fp": int(cm[0, 1]),
                "fn": int(cm[1, 0]),
                "tp": int(cm[1, 1]),
            },
        }

    # Feature coefficients from the base standardized pipeline for plain-language factor attribution
    coefs = base_pipeline.named_steps["classifier"].coef_[0]
    scaler = base_pipeline.named_steps["scaler"]
    imputer = base_pipeline.named_steps["imputer"]
    feature_importance = {
        col: round(float(coef), 4)
        for col, coef in zip(FEATURE_COLUMNS, coefs)
    }
    train_means = {
        col: round(float(m), 4) for col, m in zip(FEATURE_COLUMNS, scaler.mean_)
    }
    train_scales = {
        col: round(float(s), 4) for col, s in zip(FEATURE_COLUMNS, scaler.scale_)
    }
    train_medians = {
        col: round(float(v), 4) for col, v in zip(FEATURE_COLUMNS, imputer.statistics_)
    }

    metrics = {
        "model_name": "Calibrated Logistic Regression (Recall-Focused)",
        "model_version": "1.0.0",
        "dataset": "Pima Indians Diabetes (Public NIDDK/UCI Benchmark, n=768)",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "samples_total": int(len(X)),
        "samples_train": int(len(X_train)),
        "samples_test": int(len(X_test)),
        "positive_rate": round(float(y.mean()), 4),
        "zero_values_replaced_with_nan": missing_summary,
        "feature_columns": FEATURE_COLUMNS,
        "feature_medians_full": feature_medians,
        "train_medians": train_medians,
        "train_means": train_means,
        "train_scales": train_scales,
        "standardized_coefficients": feature_importance,
        "roc_auc": round(float(roc_auc_score(y_test, test_probs)), 4),
        "brier_score": round(float(brier_score_loss(y_test, test_probs)), 4),
        "thresholds": {
            "low_medium": low_med_thr,
            "medium_high": med_high_thr,
            "method": (
                "Derived strictly from 5-fold stratified out-of-fold probabilities on the "
                "training split (no test-set leakage): low_medium maximizes threshold while "
                "keeping recall >= 90%; medium_high maximizes Youden's J among thresholds "
                "with recall >= 70%."
            ),
        },
        "test_metrics_default_0_50": evaluate_at(0.5),
        "test_metrics_low_medium_cutoff": evaluate_at(low_med_thr),
        "test_metrics_medium_high_cutoff": evaluate_at(med_high_thr),
        "limitations": [
            "Trained on the public Pima Indians Diabetes cohort (adult females of Pima heritage); "
            "probabilities are educational screening estimates and may not generalize identically "
            "to all demographics without local clinical validation.",
            "User-intake fields not present in the Pima cohort (HbA1c, physical activity, symptoms) "
            "are surfaced as qualitative clinical context rather than forced into model weights.",
            "Missing Pima-specific measurements (skin thickness, serum insulin, pregnancies when not "
            "applicable) are imputed using the training-set medians.",
        ],
    }

    joblib.dump(calibrated_model, MODEL_PATH)
    joblib.dump(base_pipeline, BASE_PIPELINE_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print("Training complete!")
    print(json.dumps({
        "roc_auc": metrics["roc_auc"],
        "brier_score": metrics["brier_score"],
        "thresholds": metrics["thresholds"],
        "test_metrics_low_medium_cutoff": metrics["test_metrics_low_medium_cutoff"],
        "test_metrics_medium_high_cutoff": metrics["test_metrics_medium_high_cutoff"],
        "test_metrics_default_0_50": metrics["test_metrics_default_0_50"],
    }, indent=2))


if __name__ == "__main__":
    main()
