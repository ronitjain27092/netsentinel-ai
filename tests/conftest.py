
import os
import tempfile
from pathlib import Path

import pytest


# Configure an isolated database before importing the application.
TEST_DIRECTORY = tempfile.TemporaryDirectory(
    prefix="netsentinel-tests-"
)

TEST_DATABASE = (
    Path(TEST_DIRECTORY.name) / "test.db"
)

os.environ["NETSENTINEL_DATABASE_PATH"] = str(
    TEST_DATABASE
)

import numpy as np

from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.main import app, state

from backend.app.db.database import (
    engine,
    SessionLocal,
    DATABASE_PATH,
)

from backend.app.db.models import Prediction


@pytest.fixture(scope="session")
def client():

    assert DATABASE_PATH == TEST_DATABASE.resolve()

    with TestClient(app) as test_client:

        yield test_client


@pytest.fixture(scope="session")
def predictor(client):

    return state["predictor"]


@pytest.fixture(scope="session")
def valid_features(client, predictor):

    X = state["demo_X"]

    raw = predictor.scaler.inverse_transform(
        X[:1]
    )[0]

    return {
        name: float(value)
        for name, value in zip(
            predictor.features,
            raw,
        )
    }


@pytest.fixture(scope="session")
def benign_features(client, predictor):

    X = state["demo_X"]
    y = state["demo_y"]

    indices = np.flatnonzero(
        y == predictor.benign_id
    )

    raw = predictor.scaler.inverse_transform(
        X[indices[:1]]
    )[0]

    return {
        name: float(value)
        for name, value in zip(
            predictor.features,
            raw,
        )
    }


@pytest.fixture(scope="session")
def malicious_features(client, predictor):

    X = state["demo_X"]
    y = state["demo_y"]

    indices = np.flatnonzero(
        y != predictor.benign_id
    )

    raw = predictor.scaler.inverse_transform(
        X[indices[:1]]
    )[0]

    return {
        name: float(value)
        for name, value in zip(
            predictor.features,
            raw,
        )
    }


@pytest.fixture
def clean_database(client):

    with SessionLocal.begin() as session:

        session.execute(delete(Prediction))

    yield

    with SessionLocal.begin() as session:

        session.execute(delete(Prediction))


def pytest_sessionfinish(session, exitstatus):

    engine.dispose()

    TEST_DIRECTORY.cleanup()
