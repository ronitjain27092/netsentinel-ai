
from pathlib import Path
import json

import joblib
import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]

scaler = joblib.load(ROOT / "models/scaler.joblib")

encoder = joblib.load(
    ROOT / "models/label_encoder.joblib"
)

with open(
    ROOT / "models/feature_names.json",
    encoding="utf-8",
) as file:
    features = json.load(file)

test = np.load(ROOT / "data/processed/test.npz")

X = test["X"]
y = test["y"]

rng = np.random.default_rng(42)

indices = rng.choice(
    len(X),
    size=min(1000, len(X)),
    replace=False,
)

raw_features = scaler.inverse_transform(X[indices])

df = pd.DataFrame(
    raw_features,
    columns=features,
)

df["Actual Label"] = encoder.inverse_transform(
    y[indices].astype(int)
)

output = ROOT / "frontend/public/samples"

output.mkdir(parents=True, exist_ok=True)

path = output / "sample_network_traffic.csv"

df.to_csv(path, index=False)

print("Sample CSV generated successfully")
print(f"Records: {len(df)}")
print(f"Required features: {len(features)}")
print(f"Output: {path}")

print("\nTraffic distribution:")
print(df["Actual Label"].value_counts())
