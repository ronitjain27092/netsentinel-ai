
import pytest

from sqlalchemy import select, func

from backend.app.db.database import SessionLocal
from backend.app.db.models import Prediction
from backend.app.db.repository import PredictionRepository
from backend.app.db.retention import DatabaseRetention


pytestmark = pytest.mark.integration


def seed_predictions(predictor, valid_features, count):

    records = []

    for _ in range(count):

        result = predictor.predict(valid_features)

        result["source"] = "simulation"

        records.append(result)

    PredictionRepository.save_batch(records)

    return records


def count_predictions():

    with SessionLocal() as session:

        return session.scalar(
            select(func.count()).select_from(Prediction)
        )


def test_local_mode_preserves_records(
    monkeypatch,
    clean_database,
    predictor,
    valid_features,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "false"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", "5"
    )

    seed_predictions(predictor, valid_features, 10)

    assert DatabaseRetention.enforce() == 0
    assert count_predictions() == 10


def test_public_mode_removes_excess_records(
    monkeypatch,
    clean_database,
    predictor,
    valid_features,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", "5"
    )

    seed_predictions(predictor, valid_features, 10)

    assert DatabaseRetention.enforce() == 5
    assert count_predictions() == 5


def test_latest_records_preserved(
    monkeypatch,
    clean_database,
    predictor,
    valid_features,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", "5"
    )

    records = seed_predictions(
        predictor, valid_features, 10
    )

    DatabaseRetention.enforce()

    with SessionLocal() as session:

        remaining = session.scalars(
            select(Prediction.id)
            .order_by(Prediction.sequence.asc())
        ).all()

    assert list(remaining) == [
        record["id"] for record in records[-5:]
    ]


def test_below_limit_no_deletion(
    monkeypatch,
    clean_database,
    predictor,
    valid_features,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", "10"
    )

    seed_predictions(predictor, valid_features, 5)

    assert DatabaseRetention.enforce() == 0
    assert count_predictions() == 5


def test_empty_database(
    monkeypatch,
    clean_database,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    assert DatabaseRetention.enforce() == 0


def test_retention_idempotent(
    monkeypatch,
    clean_database,
    predictor,
    valid_features,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", "5"
    )

    seed_predictions(predictor, valid_features, 10)

    assert DatabaseRetention.enforce() == 5
    assert DatabaseRetention.enforce() == 0
    assert count_predictions() == 5


@pytest.mark.parametrize("limit", ["0", "-1", "invalid"])
def test_invalid_retention_limit(
    monkeypatch,
    clean_database,
    limit,
):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO", "true"
    )

    monkeypatch.setenv(
        "NETSENTINEL_MAX_RECORDS", limit
    )

    with pytest.raises(ValueError):

        DatabaseRetention.enforce()
