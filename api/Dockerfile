# ==============================================================================
# Multi-stage Dockerfile for FastAPI + Celery
# Production-ready with optimized image size and BuildKit caching
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Base image
# ------------------------------------------------------------------------------
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# ------------------------------------------------------------------------------
# Stage 2: Dependencies builder (compiles wheels)
# ------------------------------------------------------------------------------
FROM base AS builder

# Install build dependencies ONLY in the builder stage
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libpq-dev \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./

# Build python wheels using BuildKit cache mount
# This caches downloaded pip packages between builds but keeps them out of the final image
RUN --mount=type=cache,target=/root/.cache/pip \
    pip wheel --no-cache-dir --wheel-dir /app/wheels -r requirements.txt \
    && pip wheel --no-cache-dir --wheel-dir /app/wheels "celery[redis]" redis gunicorn psycopg2-binary uvloop

# ------------------------------------------------------------------------------
# Stage 3: Development image
# ------------------------------------------------------------------------------
FROM base AS development

# Install runtime dependencies needed for development
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl postgresql-client libpq-dev gcc \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install wheels from builder
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links=/wheels /wheels/* \
    && rm -rf /wheels

# Install dev dependencies if available
COPY requirements-dev.txt* ./
RUN if [ -f requirements-dev.txt ]; then \
        pip install --no-cache-dir -r requirements-dev.txt; \
    fi

COPY . .

RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ------------------------------------------------------------------------------
# Stage 4: Production final image
# ------------------------------------------------------------------------------
FROM base AS production

# Install only minimal runtime dependencies (libpq5 instead of libpq-dev)
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl postgresql-client libpq5 \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install pre-compiled wheels from builder
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links=/wheels /wheels/* \
    && rm -rf /wheels

# Copy application code (Uses .dockerignore to exclude dev/test files)
COPY . .

# Security & permissions
RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && chmod +x /app/scripts/docker-entrypoint.sh \
    && chown -R appuser:appuser /app

# Healthcheck script
RUN echo '#!/bin/sh\ncurl -f "http://localhost:${PORT:-8000}/health/live" || exit 1' > /usr/local/bin/healthcheck.sh \
    && chmod +x /usr/local/bin/healthcheck.sh

USER appuser
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD /usr/local/bin/healthcheck.sh

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]

# Use gunicorn with uvicorn workers for production (honors Railway's $PORT)
CMD ["sh", "-c", "exec gunicorn app.main:app --workers ${WEB_CONCURRENCY:-2} --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:${PORT:-8000} --access-logfile - --error-logfile - --log-level info"]
