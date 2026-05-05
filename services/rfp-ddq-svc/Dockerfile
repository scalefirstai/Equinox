FROM python:3.12-slim AS builder

ENV UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    UV_PROJECT_ENVIRONMENT=/opt/venv

RUN pip install --no-cache-dir uv==0.7.16

WORKDIR /app
COPY pyproject.toml uv.lock* ./
COPY src ./src
RUN uv sync --no-dev


FROM python:3.12-slim AS runtime

ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

COPY --from=builder /opt/venv /opt/venv
COPY --from=builder /app/src /app/src
COPY data /app/data

WORKDIR /app
EXPOSE 8000

RUN groupadd -r app && useradd -r -g app app && chown -R app:app /app/data
USER app

CMD ["python", "-m", "uvicorn", "rfp_ddq_svc.main:app", "--host", "0.0.0.0", "--port", "8000"]
