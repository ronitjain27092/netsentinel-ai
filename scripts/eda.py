
from pathlib import Path
from collections import Counter
import json

import pandas as pd
import numpy as np
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data" / "raw"
REPORT_DIR = ROOT / "reports" / "eda"

REPORT_DIR.mkdir(parents=True, exist_ok=True)

files = sorted(DATA_DIR.rglob("*.csv"))

if not files:
    raise FileNotFoundError("No CSV files found.")

total_rows = 0
label_counts = Counter()
missing_counts = Counter()
infinite_counts = Counter()
file_summary = []
all_columns = set()

print("=" * 60)
print("NETSENTINEL AI - DATASET ANALYSIS")
print("=" * 60)
print(f"CSV files found: {len(files)}")

for file in files:
    print(f"\nProcessing: {file.name}")

    file_rows = 0
    file_labels = Counter()

    for chunk in pd.read_csv(
        file,
        chunksize=50000,
        low_memory=False,
        encoding="latin1"
    ):
        chunk.columns = chunk.columns.str.strip()
        all_columns.update(chunk.columns)

        file_rows += len(chunk)
        total_rows += len(chunk)

        labels = chunk["Label"].astype(str).str.strip()

        label_counts.update(labels.value_counts().to_dict())
        file_labels.update(labels.value_counts().to_dict())

        missing_counts.update(
            chunk.isna().sum().to_dict()
        )

        numeric = chunk.select_dtypes(include=[np.number])

        infinite_counts.update(
            np.isinf(numeric).sum().to_dict()
        )

    file_summary.append({
        "file": file.name,
        "rows": file_rows,
        "size_mb": round(file.stat().st_size / 1024**2, 2),
        "labels": dict(file_labels)
    })

    print(f"Rows: {file_rows:,}")
    print(f"Traffic categories: {len(file_labels)}")

label_df = pd.DataFrame(
    label_counts.items(),
    columns=["Label", "Count"]
).sort_values("Count", ascending=False)

label_df["Percentage"] = (
    label_df["Count"] / total_rows * 100
).round(4)

label_df.to_csv(
    REPORT_DIR / "label_distribution.csv",
    index=False
)

benign = label_counts.get("BENIGN", 0)
malicious = total_rows - benign

summary = {
    "total_files": len(files),
    "total_rows": total_rows,
    "total_columns": len(all_columns),
    "total_classes": len(label_counts),
    "benign_records": benign,
    "malicious_records": malicious,
    "missing_values": {
        k: int(v) for k, v in missing_counts.items() if v > 0
    },
    "infinite_values": {
        k: int(v) for k, v in infinite_counts.items() if v > 0
    },
    "label_distribution": {
        k: int(v) for k, v in label_counts.items()
    },
    "columns": sorted(all_columns),
    "files": file_summary
}

with open(
    REPORT_DIR / "dataset_summary.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(summary, f, indent=4, ensure_ascii=False)

# Chart 1: Traffic class distribution
plt.figure(figsize=(12, 8))
plt.barh(
    label_df["Label"],
    label_df["Count"],
    color="#3b82f6"
)
plt.xscale("log")
plt.xlabel("Number of records (log scale)")
plt.title("Network Traffic Class Distribution")
plt.gca().invert_yaxis()
plt.tight_layout()
plt.savefig(
    REPORT_DIR / "class_distribution.png",
    dpi=200
)
plt.close()

# Chart 2: Benign vs malicious
plt.figure(figsize=(8, 8))
plt.pie(
    [benign, malicious],
    labels=["Benign", "Malicious"],
    autopct="%1.2f%%",
    colors=["#22c55e", "#ef4444"],
    startangle=90
)
plt.title("Benign vs Malicious Traffic")
plt.tight_layout()
plt.savefig(
    REPORT_DIR / "traffic_distribution.png",
    dpi=200
)
plt.close()

# Chart 3: Records per file
plt.figure(figsize=(12, 6))
plt.bar(
    range(len(file_summary)),
    [f["rows"] for f in file_summary],
    color="#8b5cf6"
)
plt.xticks(
    range(len(file_summary)),
    [f["file"].split(".")[0] for f in file_summary],
    rotation=45,
    ha="right"
)
plt.ylabel("Records")
plt.title("Network Records per Dataset File")
plt.tight_layout()
plt.savefig(
    REPORT_DIR / "records_per_file.png",
    dpi=200
)
plt.close()

print("\n" + "=" * 60)
print("DATASET SUMMARY")
print("=" * 60)

print(f"Total files: {len(files)}")
print(f"Total records: {total_rows:,}")
print(f"Total columns: {len(all_columns)}")
print(f"Traffic classes: {len(label_counts)}")
print(f"Benign records: {benign:,}")
print(f"Malicious records: {malicious:,}")
print(f"Missing values: {sum(missing_counts.values()):,}")
print(f"Infinite values: {sum(infinite_counts.values()):,}")

print("\nTraffic distribution:")
print(label_df.to_string(index=False))

print(f"\nReports saved to: {REPORT_DIR}")
print("EDA COMPLETED SUCCESSFULLY")
