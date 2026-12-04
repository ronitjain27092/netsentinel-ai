
import os

from sqlalchemy import delete, select, func

from backend.app.db.database import SessionLocal
from backend.app.db.models import Prediction


class DatabaseRetention:

    @staticmethod
    def enforce():

        public_demo = (
            os.getenv(
                "NETSENTINEL_PUBLIC_DEMO",
                "false",
            ).lower() == "true"
        )

        if not public_demo:
            return 0

        max_records = int(
            os.getenv(
                "NETSENTINEL_MAX_RECORDS",
                "5000",
            )
        )

        if max_records < 1:
            raise ValueError(
                "Maximum database records must be positive."
            )

        with SessionLocal.begin() as session:

            total = session.scalar(
                select(func.count()).select_from(Prediction)
            ) or 0

            excess = total - max_records

            if excess <= 0:
                return 0

            oldest_records = (
                select(Prediction.sequence)
                .order_by(Prediction.sequence.asc())
                .limit(excess)
            )

            result = session.execute(
                delete(Prediction).where(
                    Prediction.sequence.in_(oldest_records)
                )
            )

            return result.rowcount
