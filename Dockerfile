FROM node:24-alpine AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/cortex ./cortex
COPY --from=frontend /build/dist /app/static
RUN useradd --create-home cortex && mkdir -p /app/data && chown -R cortex:cortex /app/data
USER cortex
ENV CORTEX_STATIC_DIR=/app/static CORTEX_DB_PATH=/app/data/cortex.db PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["uvicorn", "cortex.main:app", "--host", "0.0.0.0", "--port", "8000"]
