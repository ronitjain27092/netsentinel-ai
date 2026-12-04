
from pathlib import Path
import sys
import json

ROOT = Path(__file__).resolve().parents[1]

sys.path.insert(0, str(ROOT))

from backend.app.db.database import (
    initialize_database,
    DATABASE_PATH,
)

from backend.app.db.repository import PredictionRepository


def main():

    initialize_database()

    print("=" * 60)
    print("NETSENTINEL AI - DATABASE INSPECTOR")
    print("=" * 60)

    print(f"\nDatabase: {DATABASE_PATH}")

    print(
        f"Database file size: "
        f"{DATABASE_PATH.stat().st_size / 1024:.2f} KB"
    )

    print("\nDATABASE STATISTICS")

    print(
        json.dumps(
            PredictionRepository.statistics(),
            indent=4,
        )
    )

    print("\nDASHBOARD STATISTICS")

    print(
        json.dumps(
            PredictionRepository.dashboard(),
            indent=4,
        )
    )

    print("\nRECENT ALERTS")

    print(
        json.dumps(
            PredictionRepository.alerts(limit=5),
            indent=4,
        )
    )

    print("\nDatabase inspection completed successfully.")


if __name__ == "__main__":
    main()
