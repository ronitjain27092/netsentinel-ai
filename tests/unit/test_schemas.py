
import pytest

from pydantic import ValidationError

from backend.app.schemas.prediction import (
    PredictionRequest,
    BatchPredictionRequest,
)


@pytest.mark.unit
class TestPredictionSchema:

    def test_valid_features(self):

        request = PredictionRequest(
            features={"Flow Duration": 100.0}
        )

        assert request.features["Flow Duration"] == 100.0

    def test_integer_conversion(self):

        request = PredictionRequest(
            features={"Flow Duration": 100}
        )

        assert isinstance(
            request.features["Flow Duration"],
            float,
        )

    def test_numeric_string_conversion(self):

        request = PredictionRequest(
            features={"Flow Duration": "100.5"}
        )

        assert request.features["Flow Duration"] == 100.5

    def test_invalid_string_rejected(self):

        with pytest.raises(ValidationError):

            PredictionRequest(
                features={"Flow Duration": "invalid"}
            )

    def test_missing_features_rejected(self):

        with pytest.raises(ValidationError):

            PredictionRequest()

    def test_null_features_rejected(self):

        with pytest.raises(ValidationError):

            PredictionRequest(features=None)

    def test_list_features_rejected(self):

        with pytest.raises(ValidationError):

            PredictionRequest(features=[1, 2, 3])


@pytest.mark.unit
class TestBatchPredictionSchema:

    def test_valid_batch(self):

        request = BatchPredictionRequest(
            records=[
                {"features": {"A": 1.0}},
                {"features": {"A": 2.0}},
            ]
        )

        assert len(request.records) == 2

    def test_empty_batch_rejected(self):

        with pytest.raises(ValidationError):

            BatchPredictionRequest(records=[])

    def test_missing_records_rejected(self):

        with pytest.raises(ValidationError):

            BatchPredictionRequest()

    def test_invalid_batch_record_rejected(self):

        with pytest.raises(ValidationError):

            BatchPredictionRequest(
                records=[{"features": {"A": "invalid"}}]
            )

    def test_maximum_batch_size(self):

        request = BatchPredictionRequest(
            records=[
                {"features": {"A": 1.0}}
                for _ in range(1000)
            ]
        )

        assert len(request.records) == 1000

    def test_oversized_batch_rejected(self):

        with pytest.raises(ValidationError):

            BatchPredictionRequest(
                records=[
                    {"features": {"A": 1.0}}
                    for _ in range(1001)
                ]
            )
