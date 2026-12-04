
from pathlib import Path
import json
import time
import joblib
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    ConfusionMatrixDisplay,
    roc_auc_score
)
from sklearn.utils.class_weight import compute_sample_weight
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = ROOT / "data" / "processed"
MODEL_DIR = ROOT / "models"
REPORT_DIR = ROOT / "reports" / "training"

REPORT_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42
N_JOBS = 4

print("=" * 60)
print("NETSENTINEL AI - MODEL TRAINING")
print("=" * 60)

train = np.load(DATA_DIR / "train.npz")
test = np.load(DATA_DIR / "test.npz")

X_train = train["X"]
y_train = train["y"]

X_test = test["X"]
y_test = test["y"]

encoder = joblib.load(
    MODEL_DIR / "label_encoder.joblib"
)

classes = encoder.classes_
class_ids = np.arange(len(classes))

print(f"Training records: {len(X_train):,}")
print(f"Testing records: {len(X_test):,}")
print(f"Features: {X_train.shape[1]}")
print(f"Classes: {len(classes)}")

models = {
    "logistic_regression": LogisticRegression(
        max_iter=500,
        class_weight="balanced",
        random_state=RANDOM_STATE
    ),

    "random_forest": RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        n_jobs=N_JOBS,
        random_state=RANDOM_STATE
    ),

    "xgboost": XGBClassifier(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method="hist",
        objective="multi:softprob",
        num_class=len(classes),
        eval_metric="mlogloss",
        n_jobs=N_JOBS,
        random_state=RANDOM_STATE
    )
}

results = []

sample_weights = compute_sample_weight(
    class_weight="balanced",
    y=y_train
)

for name, model in models.items():

    print("\n" + "=" * 60)
    print(f"TRAINING: {name.upper()}")
    print("=" * 60)

    start = time.perf_counter()

    if name == "xgboost":
        model.fit(
            X_train,
            y_train,
            sample_weight=sample_weights
        )
    else:
        model.fit(X_train, y_train)

    training_time = time.perf_counter() - start

    start = time.perf_counter()

    predictions = model.predict(X_test)

    inference_time = time.perf_counter() - start

    probabilities = model.predict_proba(X_test)

    metrics = {
        "model": name,
        "accuracy": float(
            accuracy_score(y_test, predictions)
        ),
        "precision_macro": float(
            precision_score(
                y_test,
                predictions,
                average="macro",
                zero_division=0
            )
        ),
        "recall_macro": float(
            recall_score(
                y_test,
                predictions,
                average="macro",
                zero_division=0
            )
        ),
        "f1_macro": float(
            f1_score(
                y_test,
                predictions,
                average="macro",
                zero_division=0
            )
        ),
        "f1_weighted": float(
            f1_score(
                y_test,
                predictions,
                average="weighted",
                zero_division=0
            )
        ),
        "roc_auc_macro": float(
            roc_auc_score(
                y_test,
                probabilities,
                multi_class="ovr",
                average="macro",
                labels=class_ids
            )
        ),
        "training_time_seconds": round(
            training_time, 3
        ),
        "inference_ms_per_record": round(
            inference_time / len(X_test) * 1000,
            6
        )
    }

    results.append(metrics)

    joblib.dump(
        model,
        MODEL_DIR / f"{name}.joblib",
        compress=3
    )

    report = classification_report(
        y_test,
        predictions,
        labels=class_ids,
        target_names=classes,
        output_dict=True,
        zero_division=0
    )

    with open(
        REPORT_DIR / f"{name}_report.json",
        "w",
        encoding="utf-8"
    ) as f:
        json.dump(report, f, indent=4)

    fig, ax = plt.subplots(figsize=(15, 12))

    ConfusionMatrixDisplay.from_predictions(
        y_test,
        predictions,
        labels=class_ids,
        display_labels=classes,
        xticks_rotation=90,
        cmap="Blues",
        normalize="true",
        values_format=".2f",
        ax=ax
    )

    ax.set_title(f"{name} - Normalized Confusion Matrix")

    plt.tight_layout()

    plt.savefig(
        REPORT_DIR / f"{name}_confusion_matrix.png",
        dpi=150
    )

    plt.close()

    print(f"Accuracy: {metrics['accuracy']:.4f}")
    print(f"Macro F1: {metrics['f1_macro']:.4f}")
    print(f"Weighted F1: {metrics['f1_weighted']:.4f}")
    print(f"Training time: {training_time:.2f}s")
    print(f"Model saved: {name}.joblib")


# Unsupervised anomaly detection

print("\n" + "=" * 60)
print("TRAINING: ISOLATION FOREST")
print("=" * 60)

benign_id = int(encoder.transform(["BENIGN"])[0])

benign_train = X_train[y_train == benign_id]

isolation_model = IsolationForest(
    n_estimators=100,
    contamination=0.05,
    max_samples=1024,
    random_state=RANDOM_STATE,
    n_jobs=N_JOBS
)

start = time.perf_counter()

isolation_model.fit(benign_train)

training_time = time.perf_counter() - start

raw_predictions = isolation_model.predict(X_test)

anomaly_predictions = (
    raw_predictions == -1
).astype(int)

binary_labels = (
    y_test != benign_id
).astype(int)

anomaly_scores = -isolation_model.score_samples(
    X_test
)

anomaly_metrics = {
    "model": "isolation_forest",
    "accuracy": float(
        accuracy_score(
            binary_labels,
            anomaly_predictions
        )
    ),
    "precision": float(
        precision_score(
            binary_labels,
            anomaly_predictions,
            zero_division=0
        )
    ),
    "recall": float(
        recall_score(
            binary_labels,
            anomaly_predictions,
            zero_division=0
        )
    ),
    "f1": float(
        f1_score(
            binary_labels,
            anomaly_predictions,
            zero_division=0
        )
    ),
    "roc_auc": float(
        roc_auc_score(
            binary_labels,
            anomaly_scores
        )
    ),
    "training_time_seconds": round(
        training_time, 3
    )
}

joblib.dump(
    isolation_model,
    MODEL_DIR / "isolation_forest.joblib",
    compress=3
)

with open(
    REPORT_DIR / "isolation_forest_metrics.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(anomaly_metrics, f, indent=4)

fig, ax = plt.subplots(figsize=(7, 6))

ConfusionMatrixDisplay.from_predictions(
    binary_labels,
    anomaly_predictions,
    labels=[0, 1],
    display_labels=["Benign", "Anomaly"],
    cmap="Blues",
    ax=ax
)

plt.tight_layout()

plt.savefig(
    REPORT_DIR / "isolation_forest_confusion_matrix.png",
    dpi=150
)

plt.close()

print(f"Anomaly F1: {anomaly_metrics['f1']:.4f}")
print(f"ROC-AUC: {anomaly_metrics['roc_auc']:.4f}")


# Compare supervised models

comparison = pd.DataFrame(results)

comparison = comparison.sort_values(
    "f1_macro",
    ascending=False
)

comparison.to_csv(
    REPORT_DIR / "model_comparison.csv",
    index=False
)

best_model = comparison.iloc[0]["model"]

summary = {
    "best_model": best_model,
    "selection_metric": "f1_macro",
    "training_records": len(X_train),
    "testing_records": len(X_test),
    "features": X_train.shape[1],
    "classes": classes.tolist(),
    "supervised_models": results,
    "anomaly_detection": anomaly_metrics
}

with open(
    REPORT_DIR / "training_summary.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(summary, f, indent=4)

comparison.set_index("model")[
    ["accuracy", "precision_macro",
     "recall_macro", "f1_macro"]
].plot(
    kind="bar",
    figsize=(12, 7),
    ylim=(0, 1.05)
)

plt.title("Supervised Model Performance Comparison")
plt.ylabel("Score")
plt.xticks(rotation=15)
plt.legend(loc="lower right")
plt.tight_layout()

plt.savefig(
    REPORT_DIR / "model_comparison.png",
    dpi=200
)

plt.close()

print("\n" + "=" * 60)
print("FINAL MODEL COMPARISON")
print("=" * 60)

print(comparison.to_string(index=False))

print(f"\nBest candidate model: {best_model}")
print(f"Models saved to: {MODEL_DIR}")
print(f"Reports saved to: {REPORT_DIR}")

print("\nMODEL TRAINING COMPLETED SUCCESSFULLY")
