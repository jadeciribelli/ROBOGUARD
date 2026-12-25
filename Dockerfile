FROM python:3.12-slim-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY --chown=10001:10001 app.py catalog.py ./
COPY --chown=10001:10001 data/ data/
COPY --chown=10001:10001 web/ web/

USER 10001:10001
EXPOSE 3000
CMD ["python3", "app.py", "--host", "0.0.0.0", "--port", "3000"]
