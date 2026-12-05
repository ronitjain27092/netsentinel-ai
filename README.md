
# NetSentinel AI

### AI-Powered Network Threat Intelligence Platform

![Python](https://img.shields.io/badge/Python-3.13-blue)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-green)
![XGBoost](https://img.shields.io/badge/ML-XGBoost-orange)
![Tests](https://img.shields.io/badge/Local_Tests-200_Passed-brightgreen)
![Coverage](https://img.shields.io/badge/Backend_Coverage-98%25-brightgreen)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)

## Overview

NetSentinel AI is an end-to-end machine learning and network
threat intelligence platform designed to classify network
traffic, detect anomalies, investigate potential threats,
and visualize network security metrics.

The platform combines supervised machine learning,
unsupervised anomaly detection, REST APIs, persistent
database storage, and an interactive security dashboard.

It uses the public CIC-IDS2017 intrusion detection dataset
and supports dataset replay, CSV-based traffic analysis,
and API-based predictions.

## Key Features

### Security Overview
- Interactive network security dashboard
- Traffic and attack distribution charts
- Automated traffic simulation
- Risk scoring and severity classification
- Recent network activity monitoring

### Threat Investigation Center
- Searchable and filterable threat alerts
- Detailed prediction probabilities
- Anomaly scores and feature deviations
- Severity-based investigation
- CSV report export

### Network Topology
- Interactive enterprise network visualization
- Animated network connections
- Device information panels
- Backend-derived aggregate threat statistics
- Illustrative network infrastructure

### AI Model Performance
- Logistic Regression, Random Forest and XGBoost comparison
- Isolation Forest anomaly detection
- Accuracy, precision, recall, F1 and ROC-AUC metrics
- Model selection based on macro F1 score
- Transparent evaluation limitations

### Network Traffic Analyzer
- Drag-and-drop CSV upload
- Automated feature validation
- Support for up to 10,000 records
- Batch prediction processing
- Progress monitoring and cancellation between batches
- Searchable results and CSV export

### System Settings
- Backend service health
- Model availability
- Database statistics
- Application configuration
- Testing milestone information

## Application Screenshots

### Security Overview

![Security Overview](docs/screenshots/dashboard.png)

### Threat Investigation Center

![Threat Investigation](docs/screenshots/threat-alerts.png)

### Network Topology

![Network Topology](docs/screenshots/network-topology.png)

### AI Model Performance

![AI Models](docs/screenshots/ai-models.png)

### Network Traffic Analyzer

![CSV Analyzer](docs/screenshots/csv-analyzer.png)

### System Settings

![Settings](docs/screenshots/settings.png)

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Visualization | Recharts, React Flow, Lucide React |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Machine Learning | XGBoost, Scikit-learn, Isolation Forest |
| Data Processing | NumPy, Pandas, SciPy |
| Database | SQLite, SQLAlchemy |
| Testing | Pytest, Playwright, pytest-cov |
| Code Quality | ESLint, TypeScript |
| CI | GitHub Actions workflow |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[CIC-IDS2017 Dataset] --> B[Data Cleaning and EDA]
    B --> C[Feature Engineering and Preprocessing]
    C --> D[Training and Evaluation]
    D --> E[Trained Model Artifacts]

    F[CSV Upload] --> G[FastAPI Backend]
    H[Dataset Replay] --> G
    I[API Requests] --> G

    E --> J[Prediction Service]
    G --> J

    J --> K[XGBoost Classification]
    J --> L[Isolation Forest Detection]

    K --> M[Risk and Severity Scoring]
    L --> M

    M --> N[SQLite Database]
    N --> G
    G --> O[Next.js Dashboard]

    O --> P[Threat Investigation]
    O --> Q[Network Topology]
    O --> R[Model Performance]
    O --> S[Traffic Analyzer]
    O --> T[System Settings]
```

## Dataset and Machine Learning Pipeline

Dataset: CIC-IDS2017

- Eight network traffic CSV files
- Approximately 844 MB of raw data
- 70 processed input features
- 15 traffic classes
- 168,496 training records
- 42,125 benchmark test records

The preprocessing pipeline performs:

1. Chunk-based CSV ingestion
2. Missing and infinite value handling
3. Class-aware sampling
4. Duplicate feature-vector removal
5. Stratified training and testing split
6. Constant feature removal
7. Training-only feature scaling
8. Label encoding
9. Model artifact serialization

## Model Performance

### Supervised Classification Benchmark

| Model | Accuracy | Macro Precision | Macro Recall | Macro F1 |
|---|---:|---:|---:|---:|
| Logistic Regression | 94.12% | 70.47% | 90.83% | 72.86% |
| Random Forest | 99.33% | 87.31% | 88.37% | 87.47% |
| XGBoost | 99.49% | 91.93% | 91.17% | 91.39% |

XGBoost was selected as the primary classification model
based on its macro F1 score.

![Model Comparison](reports/training/model_comparison.png)

![XGBoost Confusion Matrix](reports/training/xgboost_confusion_matrix.png)

These results are from a sampled, stratified benchmark
split that was also used for model selection. They should
not be interpreted as independent real-world performance.

### Unsupervised Anomaly Detection

Isolation Forest was trained using benign network traffic.

| Metric | Result |
|---|---:|
| Precision | 96.88% |
| Recall | 47.20% |
| F1 Score | 63.47% |
| ROC-AUC | 78.45% |

Isolation Forest provides supplementary anomaly detection
rather than replacing the primary classifier.

### Cross-Day Generalization Experiment

A separate binary XGBoost model was trained using
Monday–Thursday traffic and evaluated on Friday traffic.

Overlapping feature hashes were excluded from evaluation.

| Metric | Result |
|---|---:|
| Evaluation records | 691,179 |
| Accuracy | 70.01% |
| Balanced accuracy | 64.11% |
| Precision | 99.62% |
| Recall | 28.30% |
| F1 Score | 44.07% |
| ROC-AUC | 75.35% |
| False positive rate | 0.077% |

![Cross-Day Confusion Matrix](reports/evaluation/cross_day_confusion_matrix.png)

![Cross-Day ROC Curve](reports/evaluation/cross_day_roc_curve.png)

This experiment highlights the difficulty of detecting
previously unseen attack patterns and generalizing across
different traffic distributions.

The experiment uses a separate binary model and does not
modify the primary multiclass classifier.

See [ML Evaluation Documentation](docs/ML_EVALUATION.md)
for methodology and limitations.

## Automated Testing

The project achieved a local milestone of 200 passing
automated tests.

| Test Suite | Passing Tests |
|---|---:|
| Backend and ML | 126 |
| Frontend Navigation | 12 |
| Security Dashboard | 12 |
| Threat Investigation | 10 |
| CSV Analyzer | 12 |
| AI Model Dashboard | 8 |
| Network Topology | 8 |
| Settings | 12 |
| Total | 200 |

Additional quality checks:

- 98% combined backend statement and branch coverage
- Zero TypeScript compilation errors
- Zero ESLint errors or warnings
- Successful local production build
- Successful production browser regression suite

Frontend functional tests primarily use mocked API
responses. Backend integration tests use an isolated
temporary SQLite database.

## Continuous Integration

A GitHub Actions workflow is configured for:

- Python dependency validation
- Python syntax checks
- Artifact-independent schema tests
- TypeScript validation
- ESLint validation
- Production frontend compilation
- Mocked Playwright browser tests
- Test report artifacts

The initial workflow targets 75 automated tests:
13 backend schema tests and 62 frontend tests.

The complete 200-test local suite requires additional
model artifacts and processed datasets.

Hosted CI execution must be verified separately.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Backend health |
| GET | /api/dashboard | Security statistics |
| GET | /api/models | Model evaluation metrics |
| GET | /api/dataset | Dataset information |
| GET | /api/features | Required input features |
| POST | /api/predict | Single prediction |
| POST | /api/predict/batch | Batch predictions |
| POST | /api/simulate | Dataset traffic replay |
| GET | /api/alerts | Threat alerts |
| GET | /api/history | Prediction history |
| GET | /api/database/stats | Database statistics |

Interactive API documentation:

http://127.0.0.1:8001/docs

## Project Structure

```text
netsentinel-ai/
├── .github/
│   └── workflows/
├── backend/
│   └── app/
│       ├── db/
│       ├── schemas/
│       ├── services/
│       └── main.py
├── frontend/
│   ├── src/
│   ├── public/
│   └── tests/
├── ml/
│   ├── preprocessing/
│   ├── training/
│   └── evaluation/
├── data/
│   ├── raw/
│   ├── processed/
│   └── database/
├── models/
├── reports/
│   ├── eda/
│   ├── training/
│   └── evaluation/
├── scripts/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── ml/
├── docs/
├── requirements.txt
├── requirements-ci.txt
└── README.md
```

## Local Installation

### Prerequisites

- Python 3.13
- Node.js 26
- npm
- Git
- CIC-IDS2017 MachineLearningCSV dataset

### Backend Environment

From the repository root:

```powershell
python -m venv .venv

.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip

pip install -r requirements-ci.txt

pip install matplotlib seaborn
```

### Prepare Dataset and Train Models

Obtain the CIC-IDS2017 MachineLearningCSV dataset from
the Canadian Institute for Cybersecurity.

Place the eight CSV files inside:

```text
data/raw/MachineLearningCVE/
```

Run:

```powershell
python scripts/eda.py

python ml/preprocessing/prepare_data.py

python ml/training/train_models.py

python scripts/generate_sample_csv.py
```

The raw dataset, processed arrays and serialized model
artifacts are excluded from version control.

Only load serialized model artifacts from trusted sources.

### Start Backend

```powershell
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8001
```

### Start Frontend

Open another terminal:

```powershell
cd frontend

npm ci

"NEXT_PUBLIC_API_URL=http://127.0.0.1:8001" |
Set-Content .env.local

npm run dev
```

Application:

http://localhost:3000

## Running Tests

### Backend and ML

Requires trained models and processed datasets.

```powershell
python -m pytest --cov=backend.app --cov-branch --cov-report=term-missing
```

### Frontend

With the frontend and backend servers running:

```powershell
cd frontend

npx playwright install chromium

npm run test:e2e

npx tsc --noEmit

npm run lint
```

### Production Build

```powershell
npm run build

npm run start -- --port 3000
```

## Limitations

- This is a research and portfolio project, not a
  production intrusion detection system.
- Live network packet capture is not implemented.
- Traffic simulation replays dataset records.
- Network topology is illustrative.
- Threats are not attributed to individual devices.
- Benchmark results are not independent external validation.
- Cross-day evaluation demonstrates limited generalization.
- Risk scores are heuristic rather than calibrated probabilities.
- Feature deviations are not causal model explanations.
- Authentication and production-grade access controls
  are not implemented.

## Future Improvements

- Live network telemetry ingestion
- Streaming prediction pipelines
- Independent external dataset validation
- Improved unseen-attack detection
- Model drift monitoring
- Explainable AI integration
- Role-based access control
- Containerized deployment
- PostgreSQL integration
- Production monitoring

## Dataset Attribution

Canadian Institute for Cybersecurity, University of New Brunswick.

CIC-IDS2017:
https://www.unb.ca/cic/datasets/ids-2017.html

## Author

Ronit Jain

Computer Science Undergraduate

Interests: Artificial Intelligence, Machine Learning,
Software Engineering, Network Intelligence and Quality Assurance.


## Deployment and Public Demonstration

NetSentinel AI supports two application modes.

| Feature | Local Mode | Public Demo |
|---|---|---|
| Automatic monitoring | Enabled | Disabled |
| Simulation batch limit | 100 | 25 |
| CSV analysis | Enabled | Disabled |
| Dashboard polling | 5 seconds | 15 seconds |
| Database retention | Unlimited | 5,000 records |
| Persistent storage | Supported | Not guaranteed |
| API rate limiting | Disabled | Enabled |

### Latest Local Verification

- Backend and ML tests: 155 passed
- Frontend tests: 74 passed
- Total automated tests: 229 passed
- Local production verification: Passed
- Public demo verification: Passed

### Dataset Attribution

CIC-IDS2017, Canadian Institute for Cybersecurity,
University of New Brunswick.

https://www.unb.ca/cic/datasets/ids-2017.html

Sharafaldin, I., Lashkari, A. H., and Ghorbani, A. A.
"Toward Generating a New Intrusion Detection Dataset
and Intrusion Traffic Characterization."
ICISSP, 2018.

See [DATASET_LICENSE.md](DATASET_LICENSE.md)
for dataset attribution and redistribution details.

## Live Deployment

NetSentinel AI is deployed as a full-stack public demonstration on Vercel.

- Live Dashboard: https://netsentinel-ai-dashboard.vercel.app/
- Backend API: https://netsentinel-ai-nine.vercel.app/
- Interactive API Documentation: https://netsentinel-ai-nine.vercel.app/docs

### Deployment Architecture

- Frontend: Next.js and TypeScript on Vercel.
- Backend: FastAPI on Vercel Python serverless functions.
- Machine Learning: CPU-only XGBoost and Isolation Forest.
- Database: Temporary SQLite storage in the serverless environment.
- Hosting: Vercel Hobby.

### Deployment Verification

- 229 previously passing local automated tests.
- 155 backend and machine learning tests.
- 74 frontend Playwright tests.
- 10 live API endpoints verified with HTTP 200 responses.
- Live cloud machine learning predictions verified.
- All six frontend modules rendered successfully.

### Public Demonstration Limitations

- Network traffic is simulated using CIC-IDS2017 records.
- SQLite storage is temporary and instance-local.
- Prediction history may reset or differ between requests.
- Rate limits are instance-local rather than globally enforced.
- Custom prediction requests and CSV uploads are restricted in public mode.
- Automatic traffic simulation is disabled in public mode.
- The network topology is illustrative.
- Benchmark accuracy does not represent guaranteed real-world performance.

The complete application, including persistent local storage and
custom CSV analysis, is available when running locally.

