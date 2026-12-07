FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 CXMUSIC_HOST=0.0.0.0 CXMUSIC_PORT=9100
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/server.py .
RUN mkdir -p data downloads
EXPOSE 9100
CMD ["python", "server.py"]
