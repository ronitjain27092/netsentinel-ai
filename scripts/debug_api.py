
import sys
import traceback
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from fastapi.testclient import TestClient
from backend.app.main import app

try:
    with TestClient(app, raise_server_exceptions=True) as client:
        endpoints = [
            "/",
            "/api/health",
            "/api/features",
            "/api/models",
            "/api/dashboard"
        ]

        for endpoint in endpoints:
            print(f"\nTesting: {endpoint}")

            try:
                response = client.get(endpoint)
                print("Status:", response.status_code)
                print("Response:", response.text[:500])

            except Exception:
                traceback.print_exc()

except Exception:
    traceback.print_exc()
