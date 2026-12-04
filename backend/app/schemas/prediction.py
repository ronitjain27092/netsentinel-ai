
from pydantic import BaseModel, Field


class PredictionRequest(BaseModel):

    features: dict[str, float]


class BatchPredictionRequest(BaseModel):

    records: list[PredictionRequest] = Field(
        min_length=1,
        max_length=1000
    )
