
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler

ROOT = Path(__file__).resolve().parents[2]

RAW_DIR = ROOT / "data" / "raw"
PROCESSED_DIR = ROOT / "data" / "processed"
MODEL_DIR = ROOT / "models"
REPORT_DIR = ROOT / "reports"

for directory in [PROCESSED_DIR, MODEL_DIR, REPORT_DIR]:
    directory.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42
MAX_PER_CLASS = 50000

print("=" * 60)
print("NETSENTINEL AI - DATA PREPROCESSING")
print("=" * 60)

files = sorted(RAW_DIR.rglob("*.csv"))

if not files:
    raise FileNotFoundError("No dataset files found.")

samples = {}
original_rows = 0
invalid_rows = 0

rng = np.random.default_rng(RANDOM_STATE)

# Load and clean dataset in memory-efficient chunks
for file in files:
    print(f"\nProcessing: {file.name}")

    for chunk in pd.read_csv(
        file,
        chunksize=50000,
        encoding="latin1",
        low_memory=False
    ):
        chunk.columns = chunk.columns.str.strip()

        original_rows += len(chunk)

        chunk = chunk.dropna(subset=["Label"])
        chunk["Label"] = (
            chunk["Label"]
            .astype(str)
            .str.strip()
        )

        features = chunk.columns.drop("Label")

        chunk[features] = chunk[features].apply(
            pd.to_numeric,
            errors="coerce"
        ).astype("float32")

        chunk.replace(
            [np.inf, -np.inf],
            np.nan,
            inplace=True
        )

        before = len(chunk)
        chunk.dropna(inplace=True)
        invalid_rows += before - len(chunk)

        # Random priority sampling limits memory usage
        chunk["_sample_key"] = rng.random(len(chunk))

        for label, group in chunk.groupby("Label"):
            existing = samples.get(label)

            if existing is not None:
                group = pd.concat(
                    [existing, group],
                    ignore_index=True
                )

            samples[label] = group.nsmallest(
                MAX_PER_CLASS,
                "_sample_key"
            ).copy()

print("\nCombining sampled records...")

df = pd.concat(
    samples.values(),
    ignore_index=True
)

del samples

df.drop(columns=["_sample_key"], inplace=True)

# Remove exact duplicates
before_duplicates = len(df)

df.drop_duplicates(inplace=True)

duplicates_removed = before_duplicates - len(df)

# Remove classes too small for stratified splitting
class_counts = df["Label"].value_counts()

valid_classes = class_counts[
    class_counts >= 5
].index

df = df[df["Label"].isin(valid_classes)].copy()

# Separate features and target
X = df.drop(columns=["Label"])
y = df["Label"]

# Remove identical feature vectors to prevent
# exact duplicates appearing across train/test
unique_mask = ~X.duplicated()

X = X.loc[unique_mask].copy()
y = y.loc[unique_mask].copy()

valid_classes = y.value_counts()
valid_classes = valid_classes[valid_classes >= 5].index

mask = y.isin(valid_classes)
X = X.loc[mask]
y = y.loc[mask]

# Encode target labels
encoder = LabelEncoder()
y_encoded = encoder.fit_transform(y)

# Split before fitting feature transformations
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y_encoded,
    test_size=0.2,
    random_state=RANDOM_STATE,
    stratify=y_encoded
)

# Remove constant features using training data only
constant_columns = [
    col for col in X_train.columns
    if X_train[col].nunique() <= 1
]

X_train = X_train.drop(columns=constant_columns)
X_test = X_test.drop(columns=constant_columns)

feature_names = X_train.columns.tolist()

# Fit scaler only on training data
scaler = StandardScaler()

X_train_scaled = scaler.fit_transform(
    X_train
).astype("float32")

X_test_scaled = scaler.transform(
    X_test
).astype("float32")

# Save processed datasets
np.savez_compressed(
    PROCESSED_DIR / "train.npz",
    X=X_train_scaled,
    y=y_train
)

np.savez_compressed(
    PROCESSED_DIR / "test.npz",
    X=X_test_scaled,
    y=y_test
)

# Save preprocessing artifacts
joblib.dump(
    scaler,
    MODEL_DIR / "scaler.joblib"
)

joblib.dump(
    encoder,
    MODEL_DIR / "label_encoder.joblib"
)

with open(
    MODEL_DIR / "feature_names.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(feature_names, f, indent=4)

# Generate preprocessing report
summary = {
    "original_records": original_rows,
    "invalid_records_removed": invalid_rows,
    "sampled_duplicates_removed": duplicates_removed,
    "processed_records": len(X),
    "training_records": len(X_train),
    "testing_records": len(X_test),
    "feature_count": len(feature_names),
    "class_count": len(encoder.classes_),
    "classes": encoder.classes_.tolist(),
    "constant_features_removed": constant_columns,
    "max_sample_per_class": MAX_PER_CLASS,
    "random_state": RANDOM_STATE,
    "class_distribution": {
        str(k): int(v)
        for k, v in y.value_counts().items()
    }
}

with open(
    REPORT_DIR / "preprocessing_summary.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(summary, f, indent=4)

print("\n" + "=" * 60)
print("PREPROCESSING SUMMARY")
print("=" * 60)

print(f"Original records: {original_rows:,}")
print(f"Invalid records removed: {invalid_rows:,}")
print(f"Sampled duplicates removed: {duplicates_removed:,}")
print(f"Processed records: {len(X):,}")
print(f"Training records: {len(X_train):,}")
print(f"Testing records: {len(X_test):,}")
print(f"Features: {len(feature_names)}")
print(f"Traffic classes: {len(encoder.classes_)}")
print(f"Constant features removed: {len(constant_columns)}")

print("\nClass distribution:")
print(y.value_counts().to_string())

print("\nPREPROCESSING COMPLETED SUCCESSFULLY")
