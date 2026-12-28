FROM python:3.13-slim
WORKDIR /app
COPY LICENSE ./
ENV PHISHLENS_BIND=0.0.0.0 PYTHONDONTWRITEBYTECODE=1
COPY backend/ backend/
COPY frontend/ frontend/
COPY samples/demo.eml samples/demo.eml
USER 65532:65532
EXPOSE 8765
HEALTHCHECK --interval=30s --timeout=5s CMD ["python","-c","import urllib.request; urllib.request.urlopen('http://127.0.0.1:8765/',timeout=3)"]
CMD ["python", "-m", "backend.server"]
