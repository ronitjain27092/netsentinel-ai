#!/usr/bin/env bash

set -euo pipefail

export OMP_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1
export MKL_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1

exec python -m uvicorn backend.app.main:app \
    --host 0.0.0.0 \
    --port "${PORT:-8001}" \
    --workers 1 \
    --limit-concurrency 20 \
    --timeout-keep-alive 5