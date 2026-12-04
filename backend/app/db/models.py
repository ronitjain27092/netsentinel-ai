from sqlalchemy import (
    String,
    Float,
    Boolean,
    Integer,
    JSON,
    Index,
)

from sqlalchemy.orm import Mapped, mapped_column

from backend.app.db.database import Base


class Prediction(Base):

    __tablename__ = "predictions"

    sequence: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    id: Mapped[str] = mapped_column(
        String(36),
        unique=True,
        nullable=False,
    )

    timestamp: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        index=True,
    )

    prediction: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        index=True,
    )

    confidence: Mapped[float] = mapped_column(Float)

    is_malicious: Mapped[bool] = mapped_column(
        Boolean,
        index=True,
    )

    is_anomaly: Mapped[bool] = mapped_column(
        Boolean,
        index=True,
    )

    anomaly_score: Mapped[float] = mapped_column(Float)

    risk_score: Mapped[float] = mapped_column(Float)

    severity: Mapped[str] = mapped_column(
        String(20),
        index=True,
    )

    inference_ms: Mapped[float] = mapped_column(Float)

    model: Mapped[str] = mapped_column(String(50))

    source: Mapped[str] = mapped_column(
        String(30),
        index=True,
    )

    actual_label: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    payload: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )

    __table_args__ = (
        Index(
            "ix_predictions_severity_timestamp",
            "severity",
            "timestamp",
        ),
    )