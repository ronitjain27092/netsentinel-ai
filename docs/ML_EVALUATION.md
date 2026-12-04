# NetSentinel AI — Machine Learning Evaluation

## 1. Overview

NetSentinel AI is a machine learning-based network traffic classification and anomaly detection platform developed using the CIC-IDS2017 dataset.

Two evaluation approaches were implemented:

- Stratified multiclass model comparison.
- Day-separated binary threat detection evaluation.

The second experiment investigates generalization to traffic from an excluded capture day.

## 2. Dataset and preprocessing

- Dataset: CIC-IDS2017
- Raw CSV files: 8
- Raw dataset size: approximately 844 MB
- Processed records: 210,621
- Training records: 168,496
- Model-selection records: 42,125
- Input features: 70
- Traffic classes: 15
- Random seed: 42

Preprocessing includes numeric conversion, invalid-value removal, class-based sampling, duplicate removal, stratified splitting, training-only constant feature removal and standardization.

## 3. Multiclass model comparison

| Model | Accuracy | Macro F1 |
|---|---:|---:|
| Logistic Regression | 94.12% | 72.86% |
| Random Forest | 99.33% | 87.47% |
| XGBoost | 99.49% | 91.39% |

XGBoost was selected using macro F1 as the primary selection metric.

Additional XGBoost metrics:

- Macro precision: 91.93%
- Macro recall: 91.17%
- Weighted F1: 99.50%
- Macro ROC-AUC: 99.97%

These results were obtained on a sampled stratified model-selection split. Because the same split was used to compare and select models, the results should not be interpreted as independent final test performance.

## 4. Unsupervised anomaly detection

Isolation Forest was trained using benign training records.

| Metric | Result |
|---|---:|
| Accuracy | 58.34% |
| Precision | 96.88% |
| Recall | 47.20% |
| F1-score | 63.47% |
| ROC-AUC | 78.45% |

The anomaly detector serves as a supplementary signal rather than a replacement for supervised classification.

## 5. Cross-day evaluation

A separate binary XGBoost classifier was trained on Monday through Thursday traffic and evaluated exclusively on Friday traffic.

This experiment did not modify the existing multiclass model artifacts.

### Experimental configuration

- Training records: 174,866
- Valid Friday records before overlap filtering: 702,718
- Training feature overlaps removed: 11,539
- Final evaluation records: 691,179
- Input features: 70
- Decision threshold: 0.5
- Random seed: 42
- Training time: 2.365 seconds on the development machine

### Class distribution

| Class | Training | Evaluation |
|---|---:|---:|
| Benign | 97,485 | 402,480 |
| Malicious | 77,381 | 288,699 |

### Evaluation results

| Metric | Result |
|---|---:|
| Accuracy | 70.01% |
| Balanced accuracy | 64.11% |
| Precision | 99.62% |
| Recall | 28.30% |
| F1-score | 44.07% |
| ROC-AUC | 75.35% |
| Average precision | 77.19% |
| False positive rate | 0.077% |
| False negative rate | 71.70% |

### Confusion matrix

| Actual / Predicted | Benign | Malicious |
|---|---:|---:|
| Benign | 402,170 | 310 |
| Malicious | 207,008 | 81,691 |

### Attack-specific performance

| Attack | Records | Detected | Detection rate |
|---|---:|---:|---:|
| Bot | 1,956 | 0 | 0.00% |
| DDoS | 128,025 | 81,162 | 63.40% |
| PortScan | 158,718 | 529 | 0.33% |

## 6. Key findings

The cross-day classifier demonstrated high precision and a low false positive rate. However, its low recall indicates substantial difficulty identifying attack patterns that differ from the training distribution.

DDoS traffic achieved a comparatively higher detection rate, while Bot and PortScan detection remained inadequate.

The difference in results highlights the limitations of relying exclusively on randomly partitioned network traffic datasets. The two experiments use different classification objectives and data partitions, so their accuracy scores are not directly comparable.

## 7. Evaluation limitations

- The multiclass evaluation split was used for model selection.
- Class-based sampling changes the original traffic distribution.
- Rare attack classes have limited evaluation support.
- Exact feature-overlap filtering does not eliminate all near-duplicate traffic.
- Both experiments use the same underlying experimental network environment.
- The cross-day experiment evaluates a separate binary classifier, not the deployed multiclass model.
- Model confidence and heuristic risk scores are not calibrated probabilities of real-world threats.
- Real-time packet capture and operational network validation have not been performed.
- The current platform is a research and demonstration prototype, not a production intrusion detection system.

## 8. Future improvements

- Group-based and temporal validation across additional capture periods.
- Threshold selection using a dedicated validation dataset.
- Probability calibration.
- Improved representation of rare and unfamiliar attacks.
- Evaluation using independent network intrusion datasets.
- Concept drift and distribution shift monitoring.
- Investigation of false negatives and feature importance.

## 9. Automated quality assurance

The project successfully executed 126 automated tests with zero failures, zero errors and zero skipped tests.

Backend coverage, including statement and branch measurement, reached 98%.

The test suite covers:

- Prediction service behavior
- Request schema validation
- REST API integration
- Database persistence and transactions
- Model artifact integrity
- Dataset integrity
- Model performance reproducibility

## 10. Generated evaluation artifacts

- `reports/evaluation/cross_day_metrics.json`
- `reports/evaluation/cross_day_classification_report.json`
- `reports/evaluation/cross_day_per_attack.csv`
- `reports/evaluation/cross_day_confusion_matrix.png`
- `reports/evaluation/cross_day_roc_curve.png`
- `reports/evaluation/cross_day_precision_recall.png`

## 11. Conclusion

NetSentinel AI demonstrates an end-to-end machine learning workflow encompassing data preprocessing, model training, comparative evaluation, temporal generalization experiments, automated testing, REST API integration and interactive visualization.

The evaluation deliberately documents both successful benchmark performance and limitations under distribution shift to provide a transparent assessment of model capabilities.