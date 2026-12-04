
import pytest

from backend.app.main import state


@pytest.mark.integration
class TestSystemEndpoints:

    def test_root(self, client):

        response = client.get("/")

        assert response.status_code == 200
        assert response.json()["name"] == "NetSentinel AI"

    def test_health(self, client):

        response = client.get("/api/health")

        assert response.status_code == 200

        data = response.json()

        assert data["status"] == "healthy"
        assert data["models_loaded"] is True
        assert data["demo_available"] is True

    def test_models(self, client):

        response = client.get("/api/models")

        assert response.status_code == 200
        assert response.json()["best_model"] == "xgboost"

    def test_dataset(self, client):

        response = client.get("/api/dataset")

        assert response.status_code == 200
        assert isinstance(response.json(), dict)

    def test_features(self, client):

        response = client.get("/api/features")

        assert response.status_code == 200

        data = response.json()

        assert data["count"] == 70
        assert len(data["features"]) == 70
        assert len(data["classes"]) == 15

    def test_documentation(self, client):

        assert client.get("/docs").status_code == 200

    def test_openapi(self, client):

        response = client.get("/openapi.json")

        assert response.status_code == 200
        assert "/api/predict" in response.json()["paths"]

    def test_unknown_endpoint(self, client):

        assert client.get("/unknown").status_code == 404

    def test_invalid_http_method(self, client):

        assert client.get("/api/predict").status_code == 405


@pytest.mark.integration
class TestPredictionEndpoints:

    def test_single_prediction(
        self, client, valid_features, clean_database
    ):

        response = client.post(
            "/api/predict",
            json={"features": valid_features},
        )

        assert response.status_code == 200

        data = response.json()

        assert data["source"] == "api"
        assert 0 <= data["confidence"] <= 1

        history = client.get("/api/history").json()

        assert history["total"] == 1
        assert history["records"][0]["id"] == data["id"]

    def test_missing_features(self, client):

        response = client.post(
            "/api/predict",
            json={"features": {}},
        )

        assert response.status_code == 422

    def test_missing_body(self, client):

        response = client.post("/api/predict")

        assert response.status_code == 422

    def test_invalid_feature_type(self, client):

        response = client.post(
            "/api/predict",
            json={"features": {"A": "invalid"}},
        )

        assert response.status_code == 422

    def test_invalid_json(self, client):

        response = client.post(
            "/api/predict",
            content="{invalid",
            headers={"Content-Type": "application/json"},
        )

        assert response.status_code == 422

    def test_batch_prediction(
        self, client, valid_features, clean_database
    ):

        response = client.post(
            "/api/predict/batch",
            json={
                "records": [
                    {"features": valid_features}
                    for _ in range(5)
                ]
            },
        )

        assert response.status_code == 200

        data = response.json()

        assert data["total"] == 5
        assert len(data["results"]) == 5

        assert all(
            record["source"] == "batch"
            for record in data["results"]
        )

        assert client.get(
            "/api/history"
        ).json()["total"] == 5

    def test_empty_batch(self, client):

        response = client.post(
            "/api/predict/batch",
            json={"records": []},
        )

        assert response.status_code == 422

    def test_oversized_batch(self, client):

        response = client.post(
            "/api/predict/batch",
            json={
                "records": [
                    {"features": {}}
                    for _ in range(1001)
                ]
            },
        )

        assert response.status_code == 422

    def test_invalid_batch_is_not_saved(
        self, client, valid_features, clean_database
    ):

        response = client.post(
            "/api/predict/batch",
            json={
                "records": [
                    {"features": valid_features},
                    {"features": {}},
                ]
            },
        )

        assert response.status_code == 422

        assert client.get(
            "/api/history"
        ).json()["total"] == 0


@pytest.mark.integration
class TestSimulationEndpoints:

    @pytest.mark.parametrize(
        "traffic",
        ["mixed", "benign", "malicious"],
    )
    def test_simulation(
        self, client, clean_database, traffic
    ):

        response = client.post(
            "/api/simulate",
            params={"count": 10, "traffic": traffic},
        )

        assert response.status_code == 200

        data = response.json()

        assert data["total"] == 10

        for record in data["results"]:

            assert record["source"] == "simulation"
            assert "actual_label" in record

            if traffic == "benign":
                assert record["actual_label"] == "BENIGN"

            if traffic == "malicious":
                assert record["actual_label"] != "BENIGN"

    @pytest.mark.parametrize(
        "count",
        [0, -1, 101],
    )
    def test_invalid_count(self, client, count):

        response = client.post(
            "/api/simulate",
            params={"count": count},
        )

        assert response.status_code == 422

    def test_invalid_traffic_type(self, client):

        response = client.post(
            "/api/simulate",
            params={"traffic": "unknown"},
        )

        assert response.status_code == 422

    def test_unavailable_demo(self, client, monkeypatch):

        monkeypatch.delitem(state, "demo_X")

        response = client.post("/api/simulate")

        assert response.status_code == 503


@pytest.mark.integration
class TestMonitoringEndpoints:

    def test_empty_dashboard(
        self, client, clean_database
    ):

        data = client.get("/api/dashboard").json()

        assert data["total_traffic"] == 0
        assert data["malicious_traffic"] == 0
        assert data["recent_activity"] == []

    def test_dashboard_statistics(
        self, client, clean_database
    ):

        simulation = client.post(
            "/api/simulate?count=20"
        ).json()

        data = client.get("/api/dashboard").json()

        assert data["total_traffic"] == 20

        assert data["malicious_traffic"] == (
            simulation["malicious"]
        )

        assert data["anomalies"] == simulation["anomalies"]

        assert (
            data["benign_traffic"]
            + data["malicious_traffic"]
        ) == 20

        assert sum(
            data["threat_distribution"].values()
        ) == 20

        assert sum(
            data["severity_distribution"].values()
        ) == 20

    def test_history_limit(
        self, client, clean_database
    ):

        client.post("/api/simulate?count=10")

        data = client.get(
            "/api/history?limit=3"
        ).json()

        assert data["total"] == 10
        assert len(data["records"]) == 3

    def test_history_order(
        self, client, clean_database
    ):

        simulation = client.post(
            "/api/simulate?count=5"
        ).json()

        history = client.get(
            "/api/history"
        ).json()["records"]

        assert [r["id"] for r in history] == [
            r["id"]
            for r in reversed(simulation["results"])
        ]

    def test_alert_filter(
        self, client, clean_database
    ):

        simulation = client.post(
            "/api/simulate?count=20&traffic=malicious"
        ).json()

        expected = [
            record
            for record in simulation["results"]
            if record["is_malicious"]
            or record["is_anomaly"]
        ]

        data = client.get("/api/alerts").json()

        assert data["total"] == len(expected)

        assert all(
            record["is_malicious"]
            or record["is_anomaly"]
            for record in data["alerts"]
        )

    def test_severity_filter(
        self, client, clean_database
    ):

        simulation = client.post(
            "/api/simulate?count=20"
        ).json()

        expected = [
            record
            for record in simulation["results"]
            if record["severity"] == "critical"
            and (
                record["is_malicious"]
                or record["is_anomaly"]
            )
        ]

        data = client.get(
            "/api/alerts?severity=critical"
        ).json()

        assert data["total"] == len(expected)

        assert all(
            record["severity"] == "critical"
            for record in data["alerts"]
        )

    @pytest.mark.parametrize(
        "endpoint",
        ["/api/alerts", "/api/history"],
    )
    @pytest.mark.parametrize(
        "limit",
        [0, 1001],
    )
    def test_invalid_limit(
        self, client, endpoint, limit
    ):

        response = client.get(
            endpoint,
            params={"limit": limit},
        )

        assert response.status_code == 422

    def test_database_statistics(
        self, client, clean_database
    ):

        client.post("/api/simulate?count=5")

        response = client.get("/api/database/stats")

        assert response.status_code == 200

        data = response.json()

        assert data["engine"] == "SQLite"
        assert data["persistent_storage"] is True
        assert data["total_predictions"] == 5
        assert data["source_distribution"]["simulation"] == 5
        assert data["database_size_kb"] > 0
