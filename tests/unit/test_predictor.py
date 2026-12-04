
import math
import uuid

from datetime import datetime

import pytest


@pytest.mark.unit
class TestPredictionService:

    def test_models_loaded(self, predictor):

        assert predictor.classifier is not None
        assert predictor.anomaly_detector is not None
        assert predictor.scaler is not None
        assert predictor.encoder is not None

    def test_feature_count(self, predictor):

        assert len(predictor.features) == 70

    def test_class_count(self, predictor):

        assert len(predictor.encoder.classes_) == 15

    def test_benign_class_exists(self, predictor):

        assert "BENIGN" in predictor.encoder.classes_

    def test_valid_prediction(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert result["prediction"] in predictor.encoder.classes_
        assert result["model"] == "xgboost"

    def test_required_response_fields(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        required = {
            "id",
            "timestamp",
            "prediction",
            "confidence",
            "is_malicious",
            "is_anomaly",
            "anomaly_score",
            "risk_score",
            "severity",
            "inference_ms",
            "model",
            "top_feature_deviations",
            "probabilities",
        }

        assert required.issubset(result.keys())

    def test_valid_prediction_id(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert str(uuid.UUID(result["id"])) == result["id"]

    def test_unique_prediction_ids(
        self, predictor, valid_features
    ):

        first = predictor.predict(valid_features)
        second = predictor.predict(valid_features)

        assert first["id"] != second["id"]

    def test_timestamp_timezone(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        timestamp = datetime.fromisoformat(
            result["timestamp"]
        )

        assert timestamp.tzinfo is not None

    def test_confidence_range(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert 0 <= result["confidence"] <= 1

    def test_risk_score_range(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert 0 <= result["risk_score"] <= 100

    def test_valid_severity(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert result["severity"] in {
            "normal",
            "low",
            "medium",
            "high",
            "critical",
        }

    def test_boolean_flags(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert isinstance(result["is_malicious"], bool)
        assert isinstance(result["is_anomaly"], bool)

    def test_malicious_flag_consistency(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert result["is_malicious"] == (
            result["prediction"] != "BENIGN"
        )

    def test_finite_anomaly_score(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert math.isfinite(result["anomaly_score"])

    def test_inference_time(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert result["inference_ms"] >= 0

    def test_probability_count(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert len(result["probabilities"]) == 15

    def test_probability_sum(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        total = sum(result["probabilities"].values())

        assert total == pytest.approx(1.0, abs=0.0001)

    def test_probability_range(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert all(
            0 <= value <= 1
            for value in result["probabilities"].values()
        )

    def test_confidence_matches_probability(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        assert result["confidence"] == pytest.approx(
            result["probabilities"][result["prediction"]],
            abs=0.000001,
        )

    def test_feature_deviations(
        self, predictor, valid_features
    ):

        result = predictor.predict(valid_features)

        deviations = result["top_feature_deviations"]

        assert len(deviations) == 5

        assert all(
            item["feature"] in predictor.features
            for item in deviations
        )

    def test_deterministic_prediction(
        self, predictor, valid_features
    ):

        first = predictor.predict(valid_features)
        second = predictor.predict(valid_features)

        assert first["prediction"] == second["prediction"]
        assert first["confidence"] == second["confidence"]
        assert first["risk_score"] == second["risk_score"]

    def test_missing_feature_rejected(
        self, predictor, valid_features
    ):

        features = valid_features.copy()

        features.pop(predictor.features[0])

        with pytest.raises(ValueError, match="Missing features"):

            predictor.predict(features)

    def test_empty_features_rejected(self, predictor):

        with pytest.raises(ValueError):

            predictor.predict({})

    @pytest.mark.parametrize(
        "invalid_value",
        [float("nan"), float("inf"), float("-inf")],
    )
    def test_nonfinite_features_rejected(
        self, predictor, valid_features, invalid_value
    ):

        features = valid_features.copy()

        features[predictor.features[0]] = invalid_value

        with pytest.raises(ValueError, match="finite"):

            predictor.predict(features)

    def test_benign_sample_prediction(
        self, predictor, benign_features
    ):

        result = predictor.predict(benign_features)

        assert result["prediction"] in predictor.encoder.classes_

    def test_malicious_sample_prediction(
        self, predictor, malicious_features
    ):

        result = predictor.predict(malicious_features)

        assert result["prediction"] in predictor.encoder.classes_
