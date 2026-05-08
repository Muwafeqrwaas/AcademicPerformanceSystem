# Build from repository root:
#   docker build -f Backend/AI_Service/Dockerfile .
FROM python:3.10-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY Backend/AI_Service/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY Backend/AI_Service/app ./app
COPY Backend/APS.API/Data/student_data.csv ./data/student_data.csv

RUN mkdir -p /app/data/artifacts

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
