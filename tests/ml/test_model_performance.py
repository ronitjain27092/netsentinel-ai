
import json
from pathlib import Path

import joblib
import numpy as np
import pytest

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
)


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture(scope="module")
def evaluation_data():

    with np.load(
        ROOT / "data" / "processed" / "test.npz"
    ) as dataset:

        return dataset["X"], dataset["y"]


@pytest.fixture(scope="module")
def training_summary():

    return json.loads(
        (
            ROOT
            / "reports"
            / "training"
            / "training_summary.json"
        ).read_text(encoding="utf-8")
    )


@pytest.fixture(scope="module")
def xgboost_results(evaluation_data):

    X, y = evaluation_data

    model = joblib.load(
        ROOT / "models" / "xgboost.joblib"
    )

    return (
        y,
        model.predict(X),
        model.predict_proba(X),
    )


@pytest.mark.ml
class TestModelPerformance:

    def test_xgboost_accuracy(self, xgboost_results):

        y, predictions, _ = xgboost_results

        assert accuracy_score(y, predictions) >= 0.98

    def test_xgboost_macro_precision(
        self, xgboost_results
    ):

        y, predictions, _ = xgboost_results

        score = precision_score(
            y,
            predictions,
            average="macro",
            zero_division=0,
        )

        assert score >= 0.85

    def test_xgboost_macro_recall(
        self, xgboost_results
    ):

        y, predictions, _ = xgboost_results

        score = recall_score(
            y,
            predictions,
            average="macro",
            zero_division=0,
        )

        assert score >= 0.85

    def test_xgboost_macro_f1(self, xgboost_results):

        y, predictions, _ = xgboost_results

        assert f1_score(
            y,
            predictions,
            average="macro",
        ) >= 0.85

    def test_xgboost_roc_auc(self, xgboost_results):

        y, _, probabilities = xgboost_results

        score = roc_auc_score(
            y,
            probabilities,
            multi_class="ovr",
            average="macro",
        )

        assert score >= 0.98

    def test_probability_dimensions(
        self, xgboost_results
    ):

        y, _, probabilities = xgboost_results

        assert probabilities.shape == (len(y), 15)

    def test_probability_normalization(
        self, xgboost_results
    ):

        _, _, probabilities = xgboost_results

        assert np.allclose(
            probabilities.sum(axis=1),
            1.0,
            atol=1e-5,
        )

    def test_reported_accuracy_reproducible(
        self, xgboost_results, training_summary
    ):

        y, predictions, _ = xgboost_results

        reported = next(
            model["accuracy"]
            for model in training_summary["supervised_models"]
            if model["model"] == "xgboost"
        )

        assert accuracy_score(
            y, predictions
        ) == pytest.approx(reported, abs=1e-6)

    def test_reported_f1_reproducible(
        self, xgboost_results, training_summary
    ):

        y, predictions, _ = xgboost_results

        reported = next(
            model["f1_macro"]
            for model in training_summary["supervised_models"]
            if model["model"] == "xgboost"
        )

        assert f1_score(
            y,
            predictions,
            average="macro",
        ) == pytest.approx(reported, abs=1e-6)

    def test_isolation_forest_predictions(
        self, evaluation_data
    ):

        X, _ = evaluation_data

        model = joblib.load(
            ROOT / "models" / "isolation_forest.joblib"
        )

        predictions = model.predict(X[:1000])

        assert set(np.unique(predictions)).issubset(
            {-1, 1}
        )

    def test_isolation_forest_scores(
        self, evaluation_data
    ):

        X, _ = evaluation_data

        model = joblib.load(
            ROOT / "models" / "isolation_forest.joblib"
        )

        scores = model.score_samples(X[:1000])

        assert np.isfinite(scores).all()
