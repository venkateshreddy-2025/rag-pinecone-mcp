FROM python:3.11-slim

WORKDIR /app

RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir flask gunicorn python-dotenv \
    sentence-transformers openai pinecone

# Pre-download the embedding model at build time
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY embed_server.py .

EXPOSE 5010

CMD ["gunicorn", "--bind", "0.0.0.0:5010", "--timeout", "120", "embed_server:app"]
