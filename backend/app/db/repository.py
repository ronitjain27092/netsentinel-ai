
from sqlalchemy import select, func, or_

from backend.app.db.database import SessionLocal
from backend.app.db.models import Prediction


class PredictionRepository:

    @staticmethod
    def save(record: dict):
        PredictionRepository.save_batch([record])

    @staticmethod
    def save_batch(records: list[dict]):

        if not records:
            return

        with SessionLocal.begin() as session:

            rows = [
                Prediction(
                    id=record["id"],
                    timestamp=record["timestamp"],
                    prediction=record["prediction"],
                    confidence=record["confidence"],
                    is_malicious=record["is_malicious"],
                    is_anomaly=record["is_anomaly"],
                    anomaly_score=record["anomaly_score"],
                    risk_score=record["risk_score"],
                    severity=record["severity"],
                    inference_ms=record["inference_ms"],
                    model=record["model"],
                    source=record.get("source", "api"),
                    actual_label=record.get("actual_label"),
                    payload=dict(record),
                )
                for record in records
            ]

            session.add_all(rows)

    @staticmethod
    def history(limit: int = 100):

        with SessionLocal() as session:

            total = session.scalar(
                select(func.count()).select_from(Prediction)
            ) or 0

            rows = session.scalars(
                select(Prediction)
                .order_by(Prediction.sequence.desc())
                .limit(limit)
            ).all()

            return {
                "total": total,
                "records": [row.payload for row in rows],
            }

    @staticmethod
    def alerts(
        limit: int = 100,
        severity: str | None = None,
    ):

        conditions = [
            or_(
                Prediction.is_malicious.is_(True),
                Prediction.is_anomaly.is_(True),
            )
        ]

        if severity:
            conditions.append(
                Prediction.severity == severity.lower()
            )

        with SessionLocal() as session:

            total = session.scalar(
                select(func.count())
                .select_from(Prediction)
                .where(*conditions)
            ) or 0

            rows = session.scalars(
                select(Prediction)
                .where(*conditions)
                .order_by(Prediction.sequence.desc())
                .limit(limit)
            ).all()

            return {
                "total": total,
                "alerts": [row.payload for row in rows],
            }

    @staticmethod
    def dashboard():

        with SessionLocal() as session:

            total = session.scalar(
                select(func.count()).select_from(Prediction)
            ) or 0

            malicious = session.scalar(
                select(func.count())
                .select_from(Prediction)
                .where(Prediction.is_malicious.is_(True))
            ) or 0

            anomalies = session.scalar(
                select(func.count())
                .select_from(Prediction)
                .where(Prediction.is_anomaly.is_(True))
            ) or 0

            critical = session.scalar(
                select(func.count())
                .select_from(Prediction)
                .where(Prediction.severity == "critical")
            ) or 0

            average_risk = session.scalar(
                select(func.avg(Prediction.risk_score))
            ) or 0

            average_inference = session.scalar(
                select(func.avg(Prediction.inference_ms))
            ) or 0

            threats = session.execute(
                select(
                    Prediction.prediction,
                    func.count(),
                )
                .group_by(Prediction.prediction)
            ).all()

            severities = session.execute(
                select(
                    Prediction.severity,
                    func.count(),
                )
                .group_by(Prediction.severity)
            ).all()

            recent = session.scalars(
                select(Prediction)
                .order_by(Prediction.sequence.desc())
                .limit(20)
            ).all()

            return {
                "total_traffic": total,
                "benign_traffic": total - malicious,
                "malicious_traffic": malicious,
                "anomalies": anomalies,
                "critical_alerts": critical,
                "average_risk": round(
                    float(average_risk), 2
                ),
                "average_inference_ms": round(
                    float(average_inference), 3
                ),
                "threat_distribution": {
                    label: count
                    for label, count in threats
                },
                "severity_distribution": {
                    label: count
                    for label, count in severities
                },
                "recent_activity": [
                    row.payload for row in recent
                ],
            }

    @staticmethod
    def statistics():

        with SessionLocal() as session:

            total = session.scalar(
                select(func.count()).select_from(Prediction)
            ) or 0

            sources = session.execute(
                select(
                    Prediction.source,
                    func.count(),
                )
                .group_by(Prediction.source)
            ).all()

            oldest = session.scalar(
                select(func.min(Prediction.timestamp))
            )

            newest = session.scalar(
                select(func.max(Prediction.timestamp))
            )

            return {
                "total_predictions": total,
                "source_distribution": {
                    source: count
                    for source, count in sources
                },
                "oldest_prediction": oldest,
                "latest_prediction": newest,
            }
