
from pathlib import Path
from datetime import datetime, timezone
import json
import uuid
import time

import joblib
import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[3]
MODEL_DIR = ROOT / "models"
REPORT_DIR = ROOT / "reports"


class PredictionService:

    def __init__(self):

        print("Loading NetSentinel AI models...")

        self.scaler = joblib.load(
            MODEL_DIR / "scaler.joblib"
        )

        self.encoder = joblib.load(
            MODEL_DIR / "label_encoder.joblib"
        )

        self.classifier = joblib.load(
            MODEL_DIR / "xgboost.joblib"
        )

        self.anomaly_detector = joblib.load(
            MODEL_DIR / "isolation_forest.joblib"
        )

        self.features = json.loads(
            (MODEL_DIR / "feature_names.json")
            .read_text(encoding="utf-8")
        )

        self.training_summary = json.loads(
            (REPORT_DIR / "training" / "training_summary.json")
            .read_text(encoding="utf-8")
        )

        self.dataset_summary = json.loads(
            (REPORT_DIR / "eda" / "dataset_summary.json")
            .read_text(encoding="utf-8")
        )

        self.benign_id = int(
            self.encoder.transform(["BENIGN"])[0]
        )

        print("All models loaded successfully.")

    def predict(self, features: dict):

        missing = [
            name for name in self.features
            if name not in features
        ]

        if missing:
            raise ValueError(
                f"Missing features: {', '.join(missing)}"
            )

        frame = pd.DataFrame(
            [[features[name] for name in self.features]],
            columns=self.features
        )

        if not np.isfinite(frame.to_numpy()).all():
            raise ValueError(
                "Features must contain finite numeric values."
            )

        start = time.perf_counter()

        scaled = self.scaler.transform(
            frame
        ).astype("float32")

        probabilities = self.classifier.predict_proba(
            scaled
        )[0]

        predicted_id = int(np.argmax(probabilities))

        label = str(
            self.encoder.inverse_transform(
                [predicted_id]
            )[0]
        )

        confidence = float(
            probabilities[predicted_id]
        )

        anomaly = bool(
            self.anomaly_detector.predict(scaled)[0] == -1
        )

        anomaly_score = float(
            -self.anomaly_detector.score_samples(scaled)[0]
        )

        malicious_probability = float(
            1 - probabilities[self.benign_id]
        )

        # Heuristic risk score, not a calibrated probability
        risk_score = round(
            min(
                100,
                malicious_probability * 90
                + (10 if anomaly else 0)
            ),
            2
        )

        if risk_score >= 85:
            severity = "critical"
        elif risk_score >= 65:
            severity = "high"
        elif risk_score >= 35:
            severity = "medium"
        elif risk_score >= 10:
            severity = "low"
        else:
            severity = "normal"

        elapsed = (
            time.perf_counter() - start
        ) * 1000

        # Feature deviations from training mean.
        # These are not causal model explanations.
        deviations = np.abs(scaled[0])

        top_indices = np.argsort(
            deviations
        )[-5:][::-1]

        top_features = [
            {
                "feature": self.features[int(i)],
                "value": float(frame.iloc[0, int(i)]),
                "standardized_deviation": round(
                    float(deviations[i]), 4
                )
            }
            for i in top_indices
        ]

        return {
            "id": str(uuid.uuid4()),
            "timestamp": datetime.now(
                timezone.utc
            ).isoformat(),
            "prediction": label,
            "confidence": round(confidence, 6),
            "is_malicious": label != "BENIGN",
            "is_anomaly": anomaly,
            "anomaly_score": round(anomaly_score, 6),
            "risk_score": risk_score,
            "severity": severity,
            "inference_ms": round(elapsed, 3),
            "model": "xgboost",
            "top_feature_deviations": top_features,
            "probabilities": {
                str(name): round(float(prob), 6)
                for name, prob in zip(
                    self.encoder.classes_,
                    probabilities
                )
            }
        }
