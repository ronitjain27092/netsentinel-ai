
from pathlib import Path
import json
import time

import numpy as np
import pandas as pd

import matplotlib
matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.preprocessing import StandardScaler
from sklearn.utils.class_weight import compute_sample_weight

from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    ConfusionMatrixDisplay,
    classification_report,
    RocCurveDisplay,
    PrecisionRecallDisplay,
)

from xgboost import XGBClassifier


ROOT = Path(__file__).resolve().parents[2]

RAW_DIR = ROOT / "data" / "raw"
REPORT_DIR = ROOT / "reports" / "evaluation"

REPORT_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42
MAX_TRAIN_PER_CLASS = 100000
CHUNK_SIZE = 50000

rng = np.random.default_rng(RANDOM_STATE)


def clean_chunk(chunk):

    chunk.columns = chunk.columns.str.strip()

    chunk = chunk.dropna(subset=["Label"]).copy()

    chunk["Label"] = (
        chunk["Label"]
        .astype(str)
        .str.strip()
    )

    feature_columns = chunk.columns.drop("Label")

    chunk[feature_columns] = (
        chunk[feature_columns]
        .apply(pd.to_numeric, errors="coerce")
        .astype("float32")
    )

    chunk.replace(
        [np.inf, -np.inf],
        np.nan,
        inplace=True,
    )

    chunk.dropna(inplace=True)

    return chunk


def read_chunks(file):

    for chunk in pd.read_csv(
        file,
        chunksize=CHUNK_SIZE,
        encoding="latin1",
        low_memory=False,
    ):

        yield clean_chunk(chunk)


def load_training_data(files):

    samples = {}

    for file in files:

        print(f"Training file: {file.name}")

        for chunk in read_chunks(file):

            chunk["_target"] = (
                chunk["Label"] != "BENIGN"
            ).astype(int)

            chunk["_sample_key"] = rng.random(
                len(chunk)
            )

            for label, group in chunk.groupby("_target"):

                existing = samples.get(label)

                if existing is not None:

                    group = pd.concat(
                        [existing, group],
                        ignore_index=True,
                    )

                samples[label] = group.nsmallest(
                    MAX_TRAIN_PER_CLASS,
                    "_sample_key",
                ).copy()

    data = pd.concat(
        samples.values(),
        ignore_index=True,
    )

    return data.drop(columns=["_sample_key"])


def feature_hashes(frame):

    return pd.util.hash_pandas_object(
        frame,
        index=False,
    ).to_numpy()


def main():

    print("=" * 65)
    print("NETSENTINEL AI - CROSS-DAY EVALUATION")
    print("=" * 65)

    files = sorted(RAW_DIR.rglob("*.csv"))

    training_files = [
        file for file in files
        if file.name.lower().startswith(
            ("monday", "tuesday", "wednesday", "thursday")
        )
    ]

    testing_files = [
        file for file in files
        if file.name.lower().startswith("friday")
    ]

    if len(training_files) != 5:
        raise ValueError("Expected five training files.")

    if len(testing_files) != 3:
        raise ValueError("Expected three Friday files.")

    print("\nLoading training data...")

    train = load_training_data(training_files)

    X_train = train.drop(
        columns=["Label", "_target"]
    )

    y_train = train["_target"]

    constant_columns = [
        column for column in X_train.columns
        if X_train[column].nunique() <= 1
    ]

    X_train = X_train.drop(
        columns=constant_columns
    )

    features = X_train.columns.tolist()

    # Deduplicate using the actual model feature set.
    unique_mask = ~X_train.duplicated()

    X_train = X_train.loc[unique_mask].copy()

    y_train = y_train.loc[unique_mask].to_numpy()

    if len(np.unique(y_train)) != 2:
        raise ValueError("Both binary classes are required.")

    training_hashes = np.unique(
        feature_hashes(X_train)
    )

    scaler = StandardScaler()

    X_train_scaled = scaler.fit_transform(
        X_train
    ).astype("float32")

    print(f"\nTraining records: {len(X_train):,}")
    print(f"Features: {len(features)}")

    model = XGBClassifier(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method="hist",
        objective="binary:logistic",
        eval_metric="logloss",
        n_jobs=4,
        random_state=RANDOM_STATE,
    )

    weights = compute_sample_weight(
        class_weight="balanced",
        y=y_train,
    )

    print("\nTraining experimental binary XGBoost...")

    start = time.perf_counter()

    model.fit(
        X_train_scaled,
        y_train,
        sample_weight=weights,
    )

    training_time = time.perf_counter() - start

    actual_parts = []
    prediction_parts = []
    probability_parts = []
    label_parts = []

    overlap_removed = 0
    valid_test_records = 0

    print("\nEvaluating excluded Friday traffic...")

    for file in testing_files:

        print(f"Evaluation file: {file.name}")

        for chunk in read_chunks(file):

            X_test = chunk[features].copy()

            valid_test_records += len(X_test)

            hashes = feature_hashes(X_test)

            # Remove exact model-feature matches with training.
            overlap = np.isin(
                hashes,
                training_hashes,
            )

            overlap_removed += int(overlap.sum())

            X_test = X_test.loc[~overlap]

            labels = chunk.loc[
                ~overlap,
                "Label",
            ].to_numpy()

            if X_test.empty:
                continue

            y_test = (
                labels != "BENIGN"
            ).astype(int)

            scaled = scaler.transform(
                X_test
            ).astype("float32")

            probabilities = model.predict_proba(
                scaled
            )[:, 1]

            predictions = (
                probabilities >= 0.5
            ).astype(int)

            actual_parts.append(y_test)
            prediction_parts.append(predictions)
            probability_parts.append(probabilities)
            label_parts.append(labels)

    if not actual_parts:
        raise ValueError("No evaluation records remain.")

    y_true = np.concatenate(actual_parts)
    y_pred = np.concatenate(prediction_parts)
    probabilities = np.concatenate(probability_parts)
    original_labels = np.concatenate(label_parts)

    if len(np.unique(y_true)) != 2:
        raise ValueError("Evaluation requires both classes.")

    tn, fp, fn, tp = confusion_matrix(
        y_true,
        y_pred,
        labels=[0, 1],
    ).ravel()

    metrics = {
        "experiment": "cross_day_binary_xgboost",
        "training_days": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
        ],
        "evaluation_day": "Friday",
        "training_files": [
            file.name for file in training_files
        ],
        "evaluation_files": [
            file.name for file in testing_files
        ],
        "training_records": int(len(y_train)),
        "valid_test_records_before_overlap_filter": (
            valid_test_records
        ),
        "training_overlap_removed": overlap_removed,
        "evaluation_records": int(len(y_true)),
        "features": len(features),
        "training_class_distribution": {
            "benign": int((y_train == 0).sum()),
            "malicious": int((y_train == 1).sum()),
        },
        "evaluation_class_distribution": {
            "benign": int((y_true == 0).sum()),
            "malicious": int((y_true == 1).sum()),
        },
        "decision_threshold": 0.5,
        "accuracy": float(
            accuracy_score(y_true, y_pred)
        ),
        "balanced_accuracy": float(
            balanced_accuracy_score(y_true, y_pred)
        ),
        "precision": float(
            precision_score(
                y_true,
                y_pred,
                zero_division=0,
            )
        ),
        "recall": float(
            recall_score(
                y_true,
                y_pred,
                zero_division=0,
            )
        ),
        "f1": float(
            f1_score(
                y_true,
                y_pred,
                zero_division=0,
            )
        ),
        "roc_auc": float(
            roc_auc_score(y_true, probabilities)
        ),
        "average_precision": float(
            average_precision_score(
                y_true,
                probabilities,
            )
        ),
        "false_positive_rate": float(
            fp / max(fp + tn, 1)
        ),
        "false_negative_rate": float(
            fn / max(fn + tp, 1)
        ),
        "confusion_matrix": {
            "true_negative": int(tn),
            "false_positive": int(fp),
            "false_negative": int(fn),
            "true_positive": int(tp),
        },
        "training_time_seconds": round(
            training_time, 3
        ),
        "random_state": RANDOM_STATE,
        "production_model_modified": False,
    }

    per_attack = []

    for label in np.unique(original_labels):

        mask = original_labels == label

        per_attack.append({
            "traffic_class": str(label),
            "records": int(mask.sum()),
            "predicted_malicious": int(
                y_pred[mask].sum()
            ),
            "malicious_prediction_rate": float(
                y_pred[mask].mean()
            ),
        })

    pd.DataFrame(per_attack).to_csv(
        REPORT_DIR / "cross_day_per_attack.csv",
        index=False,
    )

    with open(
        REPORT_DIR / "cross_day_metrics.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(metrics, file, indent=4)

    report = classification_report(
        y_true,
        y_pred,
        labels=[0, 1],
        target_names=["Benign", "Malicious"],
        output_dict=True,
        zero_division=0,
    )

    with open(
        REPORT_DIR / "cross_day_classification_report.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(report, file, indent=4)

    fig, ax = plt.subplots(figsize=(7, 6))

    ConfusionMatrixDisplay.from_predictions(
        y_true,
        y_pred,
        labels=[0, 1],
        display_labels=["Benign", "Malicious"],
        cmap="Blues",
        values_format="d",
        ax=ax,
    )

    ax.set_title("Cross-Day Evaluation - Confusion Matrix")

    plt.tight_layout()

    plt.savefig(
        REPORT_DIR / "cross_day_confusion_matrix.png",
        dpi=180,
    )

    plt.close()

    fig, ax = plt.subplots(figsize=(8, 6))

    RocCurveDisplay.from_predictions(
        y_true,
        probabilities,
        ax=ax,
    )

    ax.plot(
        [0, 1],
        [0, 1],
        linestyle="--",
        color="gray",
    )

    ax.set_title("Cross-Day Evaluation - ROC Curve")

    plt.tight_layout()

    plt.savefig(
        REPORT_DIR / "cross_day_roc_curve.png",
        dpi=180,
    )

    plt.close()

    fig, ax = plt.subplots(figsize=(8, 6))

    PrecisionRecallDisplay.from_predictions(
        y_true,
        probabilities,
        ax=ax,
    )

    ax.set_title("Cross-Day Evaluation - Precision Recall")

    plt.tight_layout()

    plt.savefig(
        REPORT_DIR / "cross_day_precision_recall.png",
        dpi=180,
    )

    plt.close()

    print("\n" + "=" * 65)
    print("CROSS-DAY EVALUATION RESULTS")
    print("=" * 65)

    print(json.dumps(metrics, indent=4))

    print("\nPER-ATTACK RESULTS")

    print(
        pd.DataFrame(per_attack).to_string(
            index=False
        )
    )

    print(f"\nReports saved to: {REPORT_DIR}")

    print("Production models remain unchanged.")

    print("\nEVALUATION COMPLETED SUCCESSFULLY")


if __name__ == "__main__":

    main()
