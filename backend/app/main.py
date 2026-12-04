
import os

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from backend.app.core.protection import PublicDemoProtection
from backend.app.services.predictor import PredictionService

from backend.app.schemas.prediction import (
    PredictionRequest,
    BatchPredictionRequest,
)

from backend.app.db.database import (
    initialize_database,
    DATABASE_PATH,
)

from backend.app.db.repository import PredictionRepository
from backend.app.db.retention import DatabaseRetention


ROOT = Path(__file__).resolve().parents[2]

state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):

    initialize_database()

    DatabaseRetention.enforce()

    print("Persistent database initialized.")

    state["predictor"] = PredictionService()

    test_path = ROOT / "data" / "processed" / "test.npz"

    if test_path.exists():

        with np.load(test_path) as test:

            state["demo_X"] = test["X"]
            state["demo_y"] = test["y"]

    try:

        yield

    finally:

        state.clear()


app = FastAPI(
    title="NetSentinel AI",
    description=(
        "Machine learning powered network "
        "anomaly detection and threat classification API"
    ),
    version="1.0.0",
    lifespan=lifespan,
)


allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "NETSENTINEL_ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]


# Register protection before CORS so that
# rejected requests also receive CORS headers.

app.add_middleware(PublicDemoProtection)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def get_predictor():

    return state["predictor"]


def save_prediction(result):

    PredictionRepository.save(result)


@app.get("/")
def root():

    return {
        "name": "NetSentinel AI",
        "version": "1.0.0",
        "status": "operational",
        "documentation": "/docs",
    }


@app.get("/api/health")
def health():

    return {
        "status": "healthy",
        "models_loaded": "predictor" in state,
        "demo_available": "demo_X" in state,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),
    }


@app.get("/api/models")
def models():

    return get_predictor().training_summary


@app.get("/api/dataset")
def dataset():

    return get_predictor().dataset_summary


@app.get("/api/features")
def features():

    predictor = get_predictor()

    return {
        "count": len(predictor.features),
        "features": predictor.features,
        "classes": predictor.encoder.classes_.tolist(),
    }


@app.post("/api/predict")
def predict(request: PredictionRequest):

    try:

        result = get_predictor().predict(
            request.features
        )

        result["source"] = "api"

        save_prediction(result)

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        )


@app.post("/api/predict/batch")
def batch_predict(request: BatchPredictionRequest):

    results = []

    try:

        for record in request.records:

            result = get_predictor().predict(
                record.features
            )

            result["source"] = "batch"

            results.append(result)

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        )

    # Save only after all predictions succeed.

    PredictionRepository.save_batch(results)

    return {
        "total": len(results),
        "malicious": sum(
            r["is_malicious"] for r in results
        ),
        "anomalies": sum(
            r["is_anomaly"] for r in results
        ),
        "results": results,
    }


@app.post("/api/simulate")
def simulate(
    count: int = Query(default=10, ge=1, le=100),
    traffic: str = Query(default="mixed"),
):

    # Restrict simulation size in public demo mode.

    if (
        os.getenv(
            "NETSENTINEL_PUBLIC_DEMO",
            "false",
        ).lower() == "true"
        and count > 25
    ):

        raise HTTPException(
            status_code=422,
            detail=(
                "Public demo simulations are "
                "limited to 25 records."
            ),
        )

    if "demo_X" not in state:

        raise HTTPException(
            status_code=503,
            detail="Demo dataset unavailable.",
        )

    predictor = get_predictor()

    X = state["demo_X"]
    y = state["demo_y"]

    if traffic == "benign":

        candidates = np.flatnonzero(
            y == predictor.benign_id
        )

    elif traffic == "malicious":

        candidates = np.flatnonzero(
            y != predictor.benign_id
        )

    elif traffic == "mixed":

        candidates = np.arange(len(X))

    else:

        raise HTTPException(
            status_code=422,
            detail="Use mixed, benign or malicious.",
        )

    if len(candidates) == 0:

        raise HTTPException(
            status_code=404,
            detail="No matching demo records.",
        )

    rng = np.random.default_rng()

    indices = rng.choice(
        candidates,
        size=count,
        replace=len(candidates) < count,
    )

    raw_features = predictor.scaler.inverse_transform(
        X[indices]
    )

    results = []

    for index, values in zip(indices, raw_features):

        feature_dict = {
            name: float(value)
            for name, value in zip(
                predictor.features,
                values,
            )
        }

        result = predictor.predict(feature_dict)

        result["source"] = "simulation"

        result["actual_label"] = str(
            predictor.encoder.inverse_transform(
                [int(y[index])]
            )[0]
        )

        results.append(result)

    # Save simulation results.

    PredictionRepository.save_batch(results)

    # Enforce database retention in public demo mode.
    # Local mode remains unaffected.

    DatabaseRetention.enforce()

    return {
        "total": len(results),
        "malicious": sum(
            r["is_malicious"] for r in results
        ),
        "anomalies": sum(
            r["is_anomaly"] for r in results
        ),
        "results": results,
    }


@app.get("/api/alerts")
def alerts(
    limit: int = Query(default=50, ge=1, le=1000),
    severity: str | None = None,
):

    return PredictionRepository.alerts(
        limit=limit,
        severity=severity,
    )


@app.get("/api/history")
def prediction_history(
    limit: int = Query(default=100, ge=1, le=1000),
):

    return PredictionRepository.history(
        limit=limit
    )


@app.get("/api/dashboard")
def dashboard():

    return PredictionRepository.dashboard()


@app.get("/api/database/stats")
def database_statistics():

    statistics = PredictionRepository.statistics()

    database_size = sum(
        path.stat().st_size
        for path in [
            DATABASE_PATH,
            Path(str(DATABASE_PATH) + "-wal"),
            Path(str(DATABASE_PATH) + "-shm"),
        ]
        if path.exists()
    )

    return {
        "engine": "SQLite",
        "persistent_storage": (
            os.getenv(
                "NETSENTINEL_PERSISTENT_STORAGE",
                "true",
            ).lower() == "true"
        ),
        "database_size_kb": round(
            database_size / 1024,
            2,
        ),
        **statistics,
    }
