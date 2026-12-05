FROM python:3.11-slim

WORKDIR /app

# Hugging Face Spaces run containers as a non-root user.
RUN useradd -m -u 1000 appuser

COPY requirements.txt requirements-prod.txt ./
RUN pip install --no-cache-dir -r requirements-prod.txt

COPY . .

RUN chown -R appuser:appuser /app
USER appuser

# Hugging Face Spaces expects the app to listen on port 7860.
EXPOSE 7860

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
