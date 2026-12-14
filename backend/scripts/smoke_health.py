"""Phase 0 smoke check — run from backend/: python scripts/smoke_health.py"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from fastapi.testclient import TestClient

from app.main import app


def main() -> None:
    client = TestClient(app)
    for path in ("/health", "/api/v1/health", "/ready", "/api/v1/ready"):
        response = client.get(path)
        assert response.status_code == 200, path
        print(path, response.json())
    print("smoke ok")


if __name__ == "__main__":
    main()
