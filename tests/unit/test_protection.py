
import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from fastapi.middleware.cors import CORSMiddleware

from backend.app.core.protection import PublicDemoProtection


pytestmark = pytest.mark.unit


def create_app(monkeypatch, public_demo=True):

    monkeypatch.setenv(
        "NETSENTINEL_PUBLIC_DEMO",
        "true" if public_demo else "false",
    )

    app = FastAPI()

    @app.get("/api/health")
    def health():
        return {"status": "healthy"}

    @app.get("/api/dashboard")
    def dashboard():
        return {"status": "available"}

    @app.post("/api/simulate")
    def simulate():
        return {"status": "success"}

    @app.post("/api/predict")
    def predict():
        return {"status": "success"}

    @app.post("/api/predict/batch")
    def batch():
        return {"status": "success"}

    app.add_middleware(PublicDemoProtection)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000"],
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    return app


@pytest.fixture
def public_client(monkeypatch):

    with TestClient(create_app(monkeypatch)) as client:
        yield client


@pytest.fixture
def local_client(monkeypatch):

    with TestClient(
        create_app(monkeypatch, public_demo=False)
    ) as client:
        yield client


def test_public_health_available(public_client):

    response = public_client.get("/api/health")

    assert response.status_code == 200


def test_public_dashboard_available(public_client):

    response = public_client.get("/api/dashboard")

    assert response.status_code == 200


def test_public_simulation_allowed(public_client):

    response = public_client.post("/api/simulate")

    assert response.status_code == 200


def test_public_prediction_blocked(public_client):

    response = public_client.post("/api/predict")

    assert response.status_code == 403


def test_public_batch_prediction_blocked(public_client):

    response = public_client.post("/api/predict/batch")

    assert response.status_code == 403


def test_public_delete_blocked(public_client):

    response = public_client.delete("/api/dashboard")

    assert response.status_code == 403


def test_local_prediction_allowed(local_client):

    response = local_client.post("/api/predict")

    assert response.status_code == 200


def test_local_batch_prediction_allowed(local_client):

    response = local_client.post("/api/predict/batch")

    assert response.status_code == 200


def test_local_simulation_allowed(local_client):

    response = local_client.post("/api/simulate")

    assert response.status_code == 200


def test_cors_on_blocked_request(public_client):

    response = public_client.post(
        "/api/predict",
        headers={
            "Origin": "http://localhost:3000",
        },
    )

    assert response.status_code == 403

    assert (
        response.headers["access-control-allow-origin"]
        == "http://localhost:3000"
    )


def test_unapproved_origin(public_client):

    response = public_client.get(
        "/api/dashboard",
        headers={
            "Origin": "https://unapproved.example",
        },
    )

    assert "access-control-allow-origin" not in response.headers


def test_cors_preflight(public_client):

    response = public_client.options(
        "/api/simulate",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 200


def test_oversized_request_rejected(public_client):

    payload = b"x" * (1024 * 1024 + 1)

    response = public_client.post(
        "/api/simulate",
        content=payload,
    )

    assert response.status_code == 413


def test_small_request_allowed(public_client):

    response = public_client.post(
        "/api/simulate",
        content=b"test",
    )

    assert response.status_code == 200


def test_streamed_oversized_request_rejected(public_client):

    def chunks():

        yield b"x" * (600 * 1024)
        yield b"x" * (600 * 1024)

    response = public_client.post(
        "/api/simulate",
        content=chunks(),
    )

    assert response.status_code == 413


def test_simulation_rate_limit(public_client):

    for _ in range(20):

        response = public_client.post("/api/simulate")

        assert response.status_code == 200

    response = public_client.post("/api/simulate")

    assert response.status_code == 429


def test_simulation_retry_after_header(public_client):

    for _ in range(20):

        public_client.post("/api/simulate")

    response = public_client.post("/api/simulate")

    assert response.status_code == 429
    assert response.headers["retry-after"] == "60"


def test_global_request_limit(public_client):

    for _ in range(300):

        response = public_client.get("/api/dashboard")

        assert response.status_code == 200

    response = public_client.get("/api/dashboard")

    assert response.status_code == 429


def test_health_exempt_from_rate_limit(public_client):

    for _ in range(300):

        public_client.get("/api/dashboard")

    response = public_client.get("/api/health")

    assert response.status_code == 200


def test_local_mode_no_simulation_rate_limit(local_client):

    for _ in range(25):

        response = local_client.post("/api/simulate")

        assert response.status_code == 200
