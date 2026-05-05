FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY data ./data
COPY src ./src

# RUN python src/data_pipeline.py

EXPOSE 8080

CMD ["python", "src/llama_api.py"]
