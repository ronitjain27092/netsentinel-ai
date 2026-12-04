
import json
from pathlib import Path

import joblib
import numpy as np
import pytest


ROOT = Path(__file__).resolve().parents[2]

MODELS = ROOT / "models"
DATA = ROOT / "data" / "processed"
REPORTS = ROOT / "reports"


@pytest.mark.ml
class TestModelArtifacts:

    @pytest.mark.parametrize(
        "filename",
        [
            "scaler.joblib",
            "label_encoder.joblib",
            "feature_names.json",
            "logistic_regression.joblib",
            "random_forest.joblib",
            "xgboost.joblib",
            "isolation_forest.joblib",
        ],
    )
    def test_artifact_exists(self, filename):

        path = MODELS / filename

        assert path.exists()
        assert path.stat().st_size > 0

    def test_feature_names(self):

        features = json.loads(
            (MODELS / "feature_names.json").read_text(
                encoding="utf-8"
            )
        )

        assert len(features) == 70
        assert len(set(features)) == 70

    def test_scaler_dimensions(self):

        scaler = joblib.load(
            MODELS / "scaler.joblib"
        )

        assert scaler.n_features_in_ == 70
        assert len(scaler.mean_) == 70
        assert np.isfinite(scaler.mean_).all()
        assert np.isfinite(scaler.scale_).all()
        assert (scaler.scale_ > 0).all()

    def test_label_encoder(self):

        encoder = joblib.load(
            MODELS / "label_encoder.joblib"
        )

        assert len(encoder.classes_) == 15
        assert "BENIGN" in encoder.classes_

    @pytest.mark.parametrize(
        "filename",
        [
            "logistic_regression.joblib",
            "random_forest.joblib",
            "xgboost.joblib",
            "isolation_forest.joblib",
        ],
    )
    def test_model_loads(self, filename):

        model = joblib.load(MODELS / filename)

        assert callable(model.predict)
        assert model.n_features_in_ == 70

    @pytest.mark.parametrize(
        "filename",
        ["train.npz", "test.npz"],
    )
    def test_processed_dataset(self, filename):

        with np.load(DATA / filename) as dataset:

            X = dataset["X"]
            y = dataset["y"]

            assert X.ndim == 2
            assert X.shape[1] == 70
            assert len(X) == len(y)
            assert len(X) > 0
            assert np.isfinite(X).all()
            assert np.isfinite(y).all()
            assert y.min() >= 0
            assert y.max() < 15

    def test_training_record_count(self):

        with np.load(DATA / "train.npz") as dataset:

            assert len(dataset["X"]) == 168496

    def test_testing_record_count(self):

        with np.load(DATA / "test.npz") as dataset:

            assert len(dataset["X"]) == 42125

    def test_training_classes(self):

        with np.load(DATA / "train.npz") as dataset:

            assert len(np.unique(dataset["y"])) == 15

    def test_testing_classes(self):

        with np.load(DATA / "test.npz") as dataset:

            assert len(np.unique(dataset["y"])) == 15

    def test_training_summary(self):

        summary = json.loads(
            (
                REPORTS
                / "training"
                / "training_summary.json"
            ).read_text(encoding="utf-8")
        )

        assert summary["best_model"] == "xgboost"
        assert summary["features"] == 70
        assert summary["training_records"] == 168496
        assert summary["testing_records"] == 42125
        assert len(summary["supervised_models"]) == 3
