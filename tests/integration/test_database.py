
import pytest

from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError

from backend.app.db.database import (
    engine,
    DATABASE_PATH,
)

from backend.app.db.repository import PredictionRepository


@pytest.fixture
def sample_record(predictor, valid_features):

    record = predictor.predict(valid_features)

    record["source"] = "test"

    return record


@pytest.mark.integration
class TestDatabaseRepository:

    def test_database_exists(self, client):

        assert DATABASE_PATH.exists()

    def test_predictions_table_exists(self, client):

        assert "predictions" in inspect(
            engine
        ).get_table_names()

    def test_isolated_database(self, client):

        assert DATABASE_PATH.name == "test.db"
        assert "netsentinel-tests-" in str(DATABASE_PATH)

    def test_save_prediction(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        data = PredictionRepository.history()

        assert data["total"] == 1
        assert data["records"][0]["id"] == sample_record["id"]

    def test_payload_preservation(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        stored = PredictionRepository.history()["records"][0]

        assert stored == sample_record

    def test_batch_insert(
        self, clean_database, predictor, valid_features
    ):

        records = [
            predictor.predict(valid_features)
            for _ in range(10)
        ]

        PredictionRepository.save_batch(records)

        assert PredictionRepository.history()["total"] == 10

    def test_empty_batch(self, clean_database):

        PredictionRepository.save_batch([])

        assert PredictionRepository.history()["total"] == 0

    def test_duplicate_id_rejected(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        with pytest.raises(IntegrityError):

            PredictionRepository.save(sample_record)

        assert PredictionRepository.history()["total"] == 1

    def test_transaction_rollback(
        self, clean_database, sample_record
    ):

        with pytest.raises(IntegrityError):

            PredictionRepository.save_batch(
                [sample_record, sample_record]
            )

        assert PredictionRepository.history()["total"] == 0

    def test_database_reconnection(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        engine.dispose()

        data = PredictionRepository.history()

        assert data["total"] == 1
        assert data["records"][0]["id"] == sample_record["id"]

    def test_statistics(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        data = PredictionRepository.statistics()

        assert data["total_predictions"] == 1
        assert data["source_distribution"]["test"] == 1
        assert data["oldest_prediction"] is not None
        assert data["latest_prediction"] is not None

    def test_dashboard_aggregation(
        self, clean_database, sample_record
    ):

        PredictionRepository.save(sample_record)

        data = PredictionRepository.dashboard()

        assert data["total_traffic"] == 1

        assert data["average_risk"] == pytest.approx(
            sample_record["risk_score"],
            abs=0.01,
        )

        assert data["malicious_traffic"] == int(
            sample_record["is_malicious"]
        )

    def test_empty_statistics(self, clean_database):

        data = PredictionRepository.statistics()

        assert data["total_predictions"] == 0
        assert data["source_distribution"] == {}
        assert data["oldest_prediction"] is None
        assert data["latest_prediction"] is None

    def test_alert_exclusion(
        self, clean_database, sample_record
    ):

        sample_record["is_malicious"] = False
        sample_record["is_anomaly"] = False

        PredictionRepository.save(sample_record)

        assert PredictionRepository.alerts()["total"] == 0

    def test_anomaly_alert_inclusion(
        self, clean_database, sample_record
    ):

        sample_record["is_malicious"] = False
        sample_record["is_anomaly"] = True

        PredictionRepository.save(sample_record)

        assert PredictionRepository.alerts()["total"] == 1
