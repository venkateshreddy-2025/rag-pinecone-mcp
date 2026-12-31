# TED Talks RAG Chatbot - Complete Build & Deploy Guide

> A Retrieval-Augmented Generation chatbot that answers questions using 4,005 TED Talk transcripts. Built with Pinecone vector database, sentence-transformers embeddings, GPT-4.1-mini for generation, n8n for workflow orchestration, and deployed on Railway.

> **Note:** this guide explains how the project was built, step by step. The code blocks show the first version; the files in the repository are the current, tested ones. For setup, start with the [README](../README.md).

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Tech Stack](#2-tech-stack)
3. [APIs & Keys Used](#3-apis--keys-used)
4. [Project File Structure](#4-project-file-structure)
5. [Step 1: Data Ingestion into Pinecone](#step-1-data-ingestion-into-pinecone)
6. [Step 2: Build the RAG Query Pipeline](#step-2-build-the-rag-query-pipeline)
7. [Step 3: Build the Flask Web App (Direct Mode)](#step-3-build-the-flask-web-app-direct-mode)
8. [Step 4: Build the RAG Microservice for n8n](#step-4-build-the-rag-microservice-for-n8n)
9. [Step 5: Set Up n8n Workflow](#step-5-set-up-n8n-workflow)
10. [Step 6: Build the Chat UI](#step-6-build-the-chat-ui)
11. [Step 7: Deploy to Railway (Cloud)](#step-7-deploy-to-railway-cloud)
12. [Step 8: End-to-End Testing](#step-8-end-to-end-testing)
13. [Troubleshooting & Lessons Learned](#troubleshooting--lessons-learned)
14. [Live URLs](#live-urls)

---

## 1. Architecture Overview

```
User (Browser)
    |
    |  POST {query, history}
    v
n8n Webhook (Railway)
    |  https://YOUR-N8N.up.railway.app/webhook/rag-chat
    |
    v
RAG Microservice (Railway)
    |  https://YOUR-RAG-SERVICE.up.railway.app/rag
    |
    |--- 1. Embed query using all-MiniLM-L6-v2 (384-dim vector)
    |--- 2. Search Pinecone "ted-talks" index (top 5 matches)
    |--- 3. Build context from matched transcript chunks
    |--- 4. Send context + query to GPT-4.1-mini
    |--- 5. Return answer + sources
    |
    v
n8n Respond to Webhook
    |
    v
User sees answer + cited sources in chat UI
```

**Data flow in detail:**

```
[n8n_chat.html]  -->  POST /webhook/rag-chat  -->  [n8n Webhook Node]
                                                        |
                                                        v
                                                  [n8n HTTP Request Node]
                                                        |
                                                  POST /rag  -->  [embed_server.py]
                                                                      |
                                                        1. SentenceTransformer.encode(query)
                                                        2. Pinecone.query(vector, top_k=5)
                                                        3. OpenAI GPT-4.1-mini completion
                                                                      |
                                                                      v
                                                  {answer, sources}  <--
                                                        |
                                                        v
                                                  [n8n Respond Node]  -->  Browser
```

---

## 2. Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Embedding Model | `all-MiniLM-L6-v2` (sentence-transformers) | Converts text to 384-dimensional vectors |
| Vector Database | Pinecone (Serverless, AWS us-east-1) | Stores and searches 91,309 transcript chunk vectors |
| LLM | OpenAI `gpt-4.1-mini` | Generates natural language answers from retrieved context |
| Microservice | Python Flask + Gunicorn | Hosts the RAG pipeline as an HTTP API |
| Workflow Orchestration | n8n (self-hosted) | Routes webhook requests to the RAG service |
| Cloud Hosting | Railway | Deploys both n8n and the RAG microservice |
| Containerization | Docker | Packages the RAG microservice for Railway |
| Dataset | `ted_talks_en.csv` (4,005 TED talks) | Source transcripts for the knowledge base |

---

## 3. APIs & Keys Used

### 3.1 Pinecone (Vector Database)

- **What it does:** Stores 91,309 embedding vectors and performs cosine-similarity search
- **API Key:** `your_pinecone_api_key`
- **Index Name:** `ted-talks`
- **Index Host:** `YOUR-INDEX-HOST.pinecone.io`
- **Dimensions:** 384
- **Metric:** Cosine similarity
- **Spec:** Serverless, AWS us-east-1
- **Total Vectors:** 91,309
- **Sign up:** https://www.pinecone.io/ (free tier available)
- **Used in:** `ingest.py`, `embed_server.py`, `app.py`, `query.py`

### 3.2 OpenAI (LLM for Answer Generation)

- **What it does:** Takes retrieved context + user question and generates a coherent answer
- **API Key:** `your_openai_api_key`
- **Model:** `gpt-4.1-mini`
- **Parameters:** temperature=0.3, max_tokens=1000
- **Sign up:** https://platform.openai.com/
- **Used in:** `embed_server.py`, `app.py`

### 3.3 n8n (Workflow Automation)

- **What it does:** Acts as a webhook gateway that receives chat requests and routes them to the RAG microservice
- **Railway n8n API Key:** `your_n8n_api_key`
- **Local n8n API Key:** `your_n8n_api_key`
- **Webhook Path:** `/webhook/rag-chat`
- **Workflow ID (Railway):** `YOUR_WORKFLOW_ID`
- **n8n docs:** https://docs.n8n.io/
- **Used in:** `n8n_rag_workflow.json`, `n8n_chat.html`

### 3.4 Railway (Cloud Hosting)

- **What it does:** Hosts both n8n and the RAG microservice as always-on cloud services
- **Project Name:** `your-project-name`
- **Project ID:** `your-project-id`
- **Sign up:** https://railway.app/ (free trial, then usage-based billing)
- **CLI:** `npm install -g @railway/cli` then `railway login`

### 3.5 Sentence-Transformers (Embedding Model)

- **What it does:** Converts text strings into 384-dimensional dense vectors for semantic search
- **Model:** `all-MiniLM-L6-v2`
- **Output dimensions:** 384
- **No API key needed** - runs locally / in Docker container
- **PyPI:** `pip install sentence-transformers`
- **Used in:** `ingest.py`, `embed_server.py`, `app.py`, `query.py`

---

## 4. Project File Structure

```
RAG-TED/
├── .env                      # API keys (Pinecone, OpenAI) - NEVER commit
├── .railwayignore            # Files excluded from Railway deployment
├── Dockerfile                # Docker config for Railway RAG service
├── requirements.txt          # Python dependencies
├── ted_talks_en.csv          # Source dataset: 4,005 TED talk transcripts (45MB)
│
├── ingest.py                 # Step 1: Chunks transcripts, embeds, upserts to Pinecone
├── query.py                  # Step 2: CLI tool to test vector search
├── app.py                    # Step 3: Flask web app (direct RAG, no n8n)
├── templates/
│   └── chat.html             # UI for direct Flask app (app.py)
│
├── embed_server.py           # Step 4: RAG microservice (Flask API for n8n)
├── n8n_rag_workflow.json     # Step 5: n8n workflow definition (3 nodes)
├── n8n_chat.html             # Step 6: Chat UI that talks to n8n webhook
├── start_n8n_rag.sh          # Helper: starts embed_server + n8n locally
│
├── FULL_BUILD_GUIDE.md       # This file
├── README.md                 # Brief project overview
├── PIPELINE_WALKTHROUGH.md   # Detailed pipeline walkthrough
└── assets/                   # Static assets for documentation
```

---

## Step 1: Data Ingestion into Pinecone

### What This Does
Reads `ted_talks_en.csv` (4,005 TED talks with full transcripts), chunks each transcript into ~500 character pieces with 50-char overlap, embeds each chunk using `all-MiniLM-L6-v2`, and upserts all vectors into a Pinecone serverless index.

### Prerequisites
```bash
pip install sentence-transformers pinecone python-dotenv
```

### The .env File
Create `.env` in the project root:
```
PINECONE_API_KEY=your_pinecone_api_key
OPENAI_API_KEY=your_openai_api_key
```

### The Code: `ingest.py`

```python
import os, csv, ast
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")  # 384-dim, fast

INDEX_NAME = "ted-talks"
CSV_PATH = "ted_talks_en.csv"
CHUNK_SIZE = 500    # characters per chunk
CHUNK_OVERLAP = 50  # overlap between chunks
BATCH_SIZE = 100    # vectors per upsert batch

# Create index if it doesn't exist
existing = [idx.name for idx in pc.list_indexes()]
if INDEX_NAME not in existing:
    pc.create_index(
        name=INDEX_NAME,
        dimension=384,
        metric="cosine",
        spec={"serverless": {"cloud": "aws", "region": "us-east-1"}},
    )

index = pc.Index(INDEX_NAME)

def chunk_text(text, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    """Split text into overlapping chunks."""
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
    return chunks

# Read CSV, chunk, embed, upsert
vectors = []
total_chunks = 0

with open(CSV_PATH, "r") as f:
    reader = csv.DictReader(f)
    for row_idx, row in enumerate(reader):
        title = row.get("title", "")
        speaker = row.get("speaker_1", "")
        transcript = row.get("transcript", "")
        topics = ast.literal_eval(row.get("topics", "[]"))
        talk_id = row.get("talk_id", str(row_idx))

        chunks = chunk_text(transcript)
        for chunk_idx, chunk in enumerate(chunks):
            vec_id = f"talk_{talk_id}_chunk_{chunk_idx}"
            embedding = model.encode(chunk).tolist()
            metadata = {
                "title": title[:200],
                "speaker": speaker[:100],
                "topics": ", ".join(topics[:10]),
                "chunk_index": chunk_idx,
                "total_chunks": len(chunks),
                "talk_id": int(talk_id) if talk_id.isdigit() else 0,
                "text": chunk[:1000],
            }
            vectors.append({"id": vec_id, "values": embedding, "metadata": metadata})
            total_chunks += 1

        # Batch upsert every 100 vectors
        if len(vectors) >= BATCH_SIZE:
            index.upsert(vectors=vectors)
            vectors = []

# Flush remaining vectors
if vectors:
    index.upsert(vectors=vectors)

print(f"Done! {total_chunks} chunks ingested into Pinecone.")
```

### Run It
```bash
python ingest.py
```

**Result:** 91,309 vectors stored in the `ted-talks` Pinecone index.

### How Chunking Works
```
Original transcript (e.g., 2500 chars):
|-------- chunk 0 (500 chars) --------|
                              |-------- chunk 1 (500 chars) --------|
                                                            |-------- chunk 2 ... --------|

50-char overlap ensures no information is lost at chunk boundaries.
Each chunk gets its own 384-dim embedding vector.
```

---

## Step 2: Build the RAG Query Pipeline

### What This Does
A CLI script to test that vector search works. Encodes a query, searches Pinecone, and prints the top 5 matching transcript chunks with scores.

### The Code: `query.py`

```python
import os
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")
index = pc.Index("ted-talks")

def search(query, top_k=5):
    embedding = model.encode(query).tolist()
    results = index.query(vector=embedding, top_k=top_k, include_metadata=True)
    return results

def print_results(results):
    for i, match in enumerate(results.matches):
        m = match.metadata
        print(f"\n--- Result {i+1} (score: {match.score:.4f}) ---")
        print(f"Talk: {m.get('title')} | Speaker: {m.get('speaker')}")
        print(f"Text: {m.get('text', '')[:300]}...")

if __name__ == "__main__":
    results = search("How does climate change affect ocean levels?")
    print_results(results)
```

### Run It
```bash
python query.py
```

**Expected output:** 5 TED talk transcript chunks ranked by cosine similarity score (0.0 to 1.0).

---

## Step 3: Build the Flask Web App (Direct Mode)

### What This Does
A standalone Flask app with a chat UI. The browser sends queries directly to Flask, which does embedding + Pinecone search + GPT-4.1-mini generation all in one request. This was the first working version before adding n8n.

### The Code: `app.py`

```python
import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer
from openai import OpenAI

load_dotenv()

app = Flask(__name__)
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index("ted-talks")
embed_model = SentenceTransformer("all-MiniLM-L6-v2")
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def retrieve(query, top_k=5):
    embedding = embed_model.encode(query).tolist()
    results = index.query(vector=embedding, top_k=top_k, include_metadata=True)
    return results.matches

def build_context(matches):
    parts = []
    for m in matches:
        meta = m.metadata
        parts.append(f'[Talk: "{meta.get("title")}" by {meta.get("speaker")}]\n{meta.get("text", "")}')
    return "\n\n---\n\n".join(parts)

def generate_answer(query, context, history):
    system_prompt = (
        "You are a helpful assistant that answers questions using TED Talk transcripts. "
        "Use ONLY the provided context to answer. If the context doesn't contain enough "
        "information, say so. Always cite the talk title and speaker when referencing content."
    )
    messages = [{"role": "system", "content": system_prompt}]
    for msg in history[-6:]:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({
        "role": "user",
        "content": f"Context from TED Talks:\n\n{context}\n\n---\n\nQuestion: {query}",
    })
    response = openai_client.chat.completions.create(
        model="gpt-4.1-mini", messages=messages, temperature=0.3, max_tokens=1000,
    )
    return response.choices[0].message.content

@app.route("/")
def home():
    return render_template("chat.html")

@app.route("/ask", methods=["POST"])
def ask():
    data = request.json
    query = data.get("query", "")
    history = data.get("history", [])
    matches = retrieve(query)
    context = build_context(matches)
    answer = generate_answer(query, context, history)
    sources = [{
        "title": m.metadata.get("title", ""),
        "speaker": m.metadata.get("speaker", ""),
        "score": round(m.score, 4),
        "text": m.metadata.get("text", "")[:300],
    } for m in matches]
    return jsonify({"answer": answer, "sources": sources})

if __name__ == "__main__":
    app.run(debug=True, port=5005)
```

### Run It
```bash
python app.py
# Open http://localhost:5005 in browser
```

---

## Step 4: Build the RAG Microservice for n8n

### What This Does
A stripped-down Flask API designed to be called by n8n. Has a single `/rag` endpoint that does the entire RAG pipeline in one HTTP call. This is what gets deployed to Railway.

### Why a Separate Microservice?
n8n works by chaining HTTP calls between nodes. We tried a multi-node approach (separate /embed, /search, /generate endpoints) but n8n's expression language made it hard to pass complex data between nodes. The solution: one `/rag` endpoint that does everything.

### The Code: `embed_server.py`

```python
"""RAG microservice for n8n workflow.
- POST /embed: returns 384-dim vector
- POST /generate: builds context + calls GPT-4.1-mini
- POST /rag: full pipeline (embed + Pinecone + generate) - used by n8n
"""
import os
from flask import Flask, request, jsonify
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from openai import OpenAI
from pinecone import Pinecone

load_dotenv()

app = Flask(__name__)
model = SentenceTransformer("all-MiniLM-L6-v2")
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index("ted-talks")

@app.route("/rag", methods=["POST"])
def rag():
    """Full RAG pipeline in one call - used by n8n webhook."""
    data = request.json
    query = data.get("query", "")
    history = data.get("history", [])

    # 1. Embed the query
    vector = model.encode(query).tolist()

    # 2. Search Pinecone
    results = index.query(vector=vector, top_k=5, include_metadata=True)
    matches = []
    for m in results.matches:
        matches.append({
            "metadata": dict(m.metadata) if m.metadata else {},
            "score": float(m.score),
        })

    # 3. Generate answer with GPT-4.1-mini
    answer, sources = _generate(matches, query, history)
    return jsonify({"answer": answer, "sources": sources})

def _generate(matches, query, history):
    """Build context from Pinecone matches and call GPT-4.1-mini."""
    # Build context string from matched chunks
    parts = []
    for m in matches:
        meta = m.get("metadata", {})
        parts.append(
            f'[Talk: "{meta.get("title", "Unknown")}" by {meta.get("speaker", "Unknown")}]\n'
            f'{meta.get("text", "")}'
        )
    context = "\n\n---\n\n".join(parts)

    # Extract source info for the response
    sources = []
    for m in matches:
        meta = m.get("metadata", {})
        sources.append({
            "title": meta.get("title", ""),
            "speaker": meta.get("speaker", ""),
            "score": round(m.get("score", 0), 4),
            "text": meta.get("text", "")[:300],
        })

    # Build messages for GPT
    system_prompt = (
        "You are a helpful assistant that answers questions using TED Talk transcripts. "
        "Use ONLY the provided context to answer. If the context doesn't contain enough "
        "information, say so. Always cite the talk title and speaker when referencing content."
    )
    messages = [{"role": "system", "content": system_prompt}]
    for msg in history[-6:]:  # Keep last 6 messages for conversation context
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({
        "role": "user",
        "content": f"Context from TED Talks:\n\n{context}\n\n---\n\nQuestion: {query}",
    })

    # Call OpenAI
    response = openai_client.chat.completions.create(
        model="gpt-4.1-mini",
        messages=messages,
        temperature=0.3,
        max_tokens=1000,
    )
    answer = response.choices[0].message.content
    return answer, sources

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5010, debug=False)
```

### Endpoints

| Endpoint | Method | Input | Output |
|----------|--------|-------|--------|
| `/rag` | POST | `{"query": "...", "history": [...]}` | `{"answer": "...", "sources": [...]}` |
| `/embed` | POST | `{"text": "..."}` | `{"vector": [0.01, -0.03, ...]}` |
| `/generate` | POST | `{"matches": [...], "query": "...", "history": [...]}` | `{"answer": "...", "sources": [...]}` |

### Test Locally
```bash
python embed_server.py

# In another terminal:
curl -X POST http://127.0.0.1:5010/rag \
  -H "Content-Type: application/json" \
  -d '{"query": "What makes a great leader?", "history": []}'
```

---

## Step 5: Set Up n8n Workflow

### What This Does
n8n acts as a webhook gateway. The chat UI sends requests to n8n's webhook URL, n8n forwards the request to the RAG microservice, and returns the response.

### Why n8n?
- Provides a visual workflow editor
- Handles webhook routing, retries, and logging
- Can be extended with additional nodes (email notifications, logging, rate limiting, etc.)
- Separates the frontend entry point from the backend processing

### The Workflow: `n8n_rag_workflow.json`

A simple 3-node workflow:

```
[Webhook] --> [RAG Pipeline (HTTP Request)] --> [Respond to Webhook]
```

```json
{
  "id": "rag-ted-workflow-001",
  "name": "TED Talks RAG Chatbot",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "rag-chat",
        "responseMode": "responseNode",
        "options": { "allowedOrigins": "*" }
      },
      "id": "webhook-1",
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2,
      "position": [200, 300],
      "webhookId": "rag-chat"
    },
    {
      "parameters": {
        "method": "POST",
        "url": "http://YOUR-RAG-SERVICE.railway.internal:5010/rag",
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "={{ JSON.stringify({ query: $json.body.query, history: $json.body.history || [] }) }}",
        "options": { "timeout": 120000 }
      },
      "id": "rag-1",
      "name": "RAG Pipeline",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [460, 300]
    },
    {
      "parameters": {
        "respondWith": "allIncomingItems",
        "options": {
          "responseHeaders": {
            "entries": [
              { "name": "Access-Control-Allow-Origin", "value": "*" }
            ]
          }
        }
      },
      "id": "respond-1",
      "name": "Respond to Webhook",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1.1,
      "position": [720, 300]
    }
  ],
  "connections": {
    "Webhook": { "main": [[{ "node": "RAG Pipeline", "type": "main", "index": 0 }]] },
    "RAG Pipeline": { "main": [[{ "node": "Respond to Webhook", "type": "main", "index": 0 }]] }
  },
  "settings": { "executionOrder": "v1" }
}
```

### Node Details

**Node 1 - Webhook:**
- Listens on `POST /webhook/rag-chat`
- `responseMode: "responseNode"` means it waits for the Respond node to send the response (not auto-respond)
- `allowedOrigins: "*"` enables CORS so any browser can call it

**Node 2 - RAG Pipeline (HTTP Request):**
- Forwards the request body to the RAG microservice
- Uses Railway internal networking (`YOUR-RAG-SERVICE.railway.internal:5010`) for low-latency service-to-service communication
- `jsonBody` expression extracts `query` and `history` from the webhook body
- 120-second timeout (embedding + Pinecone + GPT can take time on cold start)

**Node 3 - Respond to Webhook:**
- Returns whatever the RAG Pipeline node received
- Adds CORS header so the browser can read the response
- `respondWith: "allIncomingItems"` returns the full response from the HTTP request

### Running n8n Locally

```bash
# Install n8n
npm install -g n8n

# Import the workflow
n8n import:workflow --input=n8n/n8n_rag_workflow.json

# Activate it
n8n update:workflow --id=rag-ted-workflow-001 --active=true

# Start n8n
n8n start
# n8n editor available at http://localhost:5678
# Webhook available at http://localhost:5678/webhook/rag-chat
```

### Importing via n8n REST API (used for Railway)

```bash
N8N_URL="https://YOUR-N8N.up.railway.app"
N8N_API_KEY="your_n8n_api_key"

# Import workflow
curl -X POST "$N8N_URL/api/v1/workflows" \
  -H "X-N8N-API-KEY: $N8N_API_KEY" \
  -H "Content-Type: application/json" \
  -d @n8n/n8n_rag_workflow.json

# Activate workflow (replace WORKFLOW_ID with the returned ID)
curl -X POST "$N8N_URL/api/v1/workflows/WORKFLOW_ID/activate" \
  -H "X-N8N-API-KEY: $N8N_API_KEY"
```

### Local Startup Script: `start_n8n_rag.sh`

```bash
#!/bin/bash
cd "$(dirname "$0")"

# Kill existing processes
pkill -f "embed_server.py" 2>/dev/null
pkill -f "n8n start" 2>/dev/null
sleep 1

# 1. Start RAG microservice
python3 embed_server.py &>/tmp/embed_server.log &

# 2. Import and activate n8n workflow
n8n import:workflow --input=n8n/n8n_rag_workflow.json 2>/dev/null
n8n update:workflow --id=rag-ted-workflow-001 --active=true 2>/dev/null

# 3. Start n8n
n8n start &>/tmp/n8n.log &

echo "n8n Editor:   http://localhost:5678"
echo "Webhook URL:  http://localhost:5678/webhook/rag-chat"
echo "RAG Server:   http://127.0.0.1:5010"
echo "Chat UI:      Open n8n/n8n_chat.html in your browser"
```

---

## Step 6: Build the Chat UI

### What This Does
A single-file HTML/CSS/JS chat interface. Dark-themed, responsive, sends messages to the n8n webhook, and displays answers with expandable source citations.

### The Code: `n8n_chat.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>TED Talks RAG - n8n</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #0a0a0a; color: #e0e0e0;
    height: 100vh; display: flex; flex-direction: column;
  }
  header {
    background: linear-gradient(135deg, #1a1a2e, #16213e);
    padding: 16px 24px; border-bottom: 1px solid #2a2a4a;
    display: flex; align-items: center; gap: 12px;
  }
  header .dot { width: 10px; height: 10px; border-radius: 50%; background: #00d4aa; }
  header h1 { font-size: 18px; font-weight: 600; color: #fff; }
  header span { font-size: 12px; color: #888; margin-left: auto; }
  #chat {
    flex: 1; overflow-y: auto; padding: 24px;
    display: flex; flex-direction: column; gap: 16px;
  }
  .msg {
    max-width: 75%; padding: 12px 16px; border-radius: 12px;
    line-height: 1.6; font-size: 14px; word-wrap: break-word;
  }
  .msg.user {
    align-self: flex-end; background: #2563eb; color: #fff;
    border-bottom-right-radius: 4px;
  }
  .msg.bot {
    align-self: flex-start; background: #1e1e2e;
    border: 1px solid #2a2a4a; border-bottom-left-radius: 4px;
  }
  .sources { margin-top: 10px; padding-top: 10px; border-top: 1px solid #333; }
  .sources summary { cursor: pointer; font-size: 12px; color: #888; }
  .source-item {
    margin-top: 8px; padding: 8px 10px; background: #151525;
    border-radius: 6px; font-size: 12px;
  }
  .source-item .title { color: #60a5fa; font-weight: 600; }
  .source-item .score { color: #00d4aa; float: right; }
  .source-item .preview { color: #777; margin-top: 4px; font-size: 11px; }
  #input-bar {
    padding: 16px 24px; background: #111;
    border-top: 1px solid #222; display: flex; gap: 10px;
  }
  #input-bar input {
    flex: 1; padding: 12px 16px; border-radius: 8px;
    border: 1px solid #333; background: #1a1a1a;
    color: #e0e0e0; font-size: 14px; outline: none;
  }
  #input-bar button {
    padding: 12px 24px; border-radius: 8px; border: none;
    background: #2563eb; color: #fff; font-size: 14px;
    font-weight: 600; cursor: pointer;
  }
</style>
</head>
<body>
<header>
  <div class="dot"></div>
  <h1>TED Talks RAG Chatbot</h1>
  <span>Powered by n8n + Pinecone + GPT-4.1-mini</span>
</header>
<div id="chat">
  <div class="msg bot">
    Welcome! Ask me anything about TED Talks.
  </div>
</div>
<div id="input-bar">
  <input id="query" type="text" placeholder="Ask about TED talks..." autocomplete="off" />
  <button id="send" onclick="sendMessage()">Send</button>
</div>
<script>
// IMPORTANT: Change this URL to your n8n webhook
const N8N_WEBHOOK = "https://YOUR-N8N.up.railway.app/webhook/rag-chat";
let history = [];

document.getElementById("query").addEventListener("keydown", e => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() {
  const input = document.getElementById("query");
  const query = input.value.trim();
  if (!query) return;

  appendMsg(query, "user");
  input.value = "";

  try {
    const res = await fetch(N8N_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, history })
    });
    let data = await res.json();

    // n8n wraps respondToWebhook output in an array
    if (Array.isArray(data)) data = data[0];

    let html = escapeHtml(data.answer || "No answer received.");
    if (data.sources && data.sources.length > 0) {
      html += `<div class="sources"><details><summary>${data.sources.length} sources</summary>`;
      for (const s of data.sources) {
        html += `<div class="source-item">
          <span class="title">${escapeHtml(s.title)}</span>
          <span class="score">${s.score}</span><br>
          <span class="speaker">${escapeHtml(s.speaker)}</span>
          <div class="preview">${escapeHtml(s.text)}</div>
        </div>`;
      }
      html += `</details></div>`;
    }
    appendMsg(html, "bot", true);

    history.push({ role: "user", content: query });
    history.push({ role: "assistant", content: data.answer || "" });
    if (history.length > 10) history = history.slice(-10);
  } catch (err) {
    appendMsg("Error: Could not reach the n8n workflow.", "bot");
  }
}

function appendMsg(content, role, isHtml = false) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  if (isHtml) div.innerHTML = content; else div.textContent = content;
  document.getElementById("chat").appendChild(div);
  document.getElementById("chat").scrollTop = 999999;
}

function escapeHtml(text) {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}
</script>
</body>
</html>
```

### Key Implementation Details

1. **n8n array unwrapping:** n8n's `respondToWebhook` node wraps the response in an array. The UI handles this with: `if (Array.isArray(data)) data = data[0];`

2. **Conversation history:** The last 10 messages (5 pairs) are sent with each request so GPT has conversation context. The server further trims to the last 6.

3. **Sources display:** Each answer includes expandable source citations showing the TED talk title, speaker, similarity score, and a preview of the matched text.

---

## Step 7: Deploy to Railway (Cloud)

### Overview
Two services deployed to Railway under one project:
1. **n8n** - Workflow engine (webhook gateway)
2. **RAG Service** - Python microservice (embed_server.py)

### 7.1 Deploy n8n to Railway

Railway has a one-click n8n template:

1. Go to https://railway.app/
2. Click "New Project" > "Deploy a Template" > search "n8n"
3. Deploy the n8n template
4. Once deployed, visit the generated URL to set up the owner account (email + password)
5. Go to n8n Settings > API > Create API key

**n8n Railway URL:** `https://YOUR-N8N.up.railway.app`

### 7.2 Deploy RAG Microservice to Railway

#### The Dockerfile

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# CRITICAL: Install CPU-only PyTorch first to avoid pulling 2GB+ CUDA packages
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir flask gunicorn python-dotenv \
    sentence-transformers openai pinecone

# Pre-download the embedding model at build time (not at runtime)
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY embed_server.py .

EXPOSE 5010

CMD ["gunicorn", "--bind", "0.0.0.0:5010", "--timeout", "120", "embed_server:app"]
```

**Why CPU-only PyTorch?** `sentence-transformers` depends on PyTorch. By default, `pip install torch` on Linux pulls the CUDA-enabled version (~2GB). Since Railway runs on CPU, we use the CPU-only wheel (`--index-url https://download.pytorch.org/whl/cpu`) which is ~200MB. This is critical - the CUDA version causes Railway deployments to fail due to image size.

**Why pre-download the model?** The `SentenceTransformer('all-MiniLM-L6-v2')` line in the Dockerfile downloads the ~80MB model during build, not at runtime. This means the first request doesn't have a 30-second cold start.

#### The .railwayignore

```
ted_talks_en.csv
assets/
templates/
clips/
*.pptx
*.docx
*.svg
*.md
create_*.js
n8n_chat.html
n8n_rag_workflow.json
start_n8n_rag.sh
app.py
query.py
ingest.py
package.json
package-lock.json
node_modules/
```

Only `embed_server.py` and `Dockerfile` are deployed. The 45MB CSV and all other files are excluded.

#### Deploy via Railway CLI

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login (opens browser)
railway login

# Link to the project
railway link

# Set environment variables on the RAG service
railway variables set PINECONE_API_KEY=your_pinecone_api_key
railway variables set OPENAI_API_KEY=your_openai_api_key
railway variables set PORT=5010

# Deploy
railway up --detach

# Check status
railway status
```

**RAG Service Railway URL:** `https://YOUR-RAG-SERVICE.up.railway.app`

### 7.3 Import Workflow to Railway n8n

After both services are running, import the workflow to the Railway n8n instance:

```bash
N8N_URL="https://YOUR-N8N.up.railway.app"
N8N_API_KEY="your-n8n-api-key"

# Import workflow
curl -X POST "$N8N_URL/api/v1/workflows" \
  -H "X-N8N-API-KEY: $N8N_API_KEY" \
  -H "Content-Type: application/json" \
  -d @n8n/n8n_rag_workflow.json

# Activate (replace ID with returned workflow ID)
curl -X POST "$N8N_URL/api/v1/workflows/YOUR_WORKFLOW_ID/activate" \
  -H "X-N8N-API-KEY: $N8N_API_KEY"
```

### 7.4 Railway Internal Networking

The n8n workflow uses Railway's internal networking to call the RAG service:
```
http://YOUR-RAG-SERVICE.railway.internal:5010/rag
```

This is faster and free (no egress charges) compared to calling the public URL. Railway services within the same project can reach each other via `<service-name>.railway.internal:<port>`.

---

## Step 8: End-to-End Testing

### Test the RAG Service Directly

```bash
curl -X POST https://YOUR-RAG-SERVICE.up.railway.app/rag \
  -H "Content-Type: application/json" \
  -d '{"query": "What makes a great leader?", "history": []}'
```

Expected response:
```json
{
  "answer": "Based on the TED Talk transcripts, great leadership involves...",
  "sources": [
    {
      "title": "How great leaders inspire action",
      "speaker": "Simon Sinek",
      "score": 0.7823,
      "text": "..."
    }
  ]
}
```

### Test the n8n Webhook

```bash
curl -X POST https://YOUR-N8N.up.railway.app/webhook/rag-chat \
  -H "Content-Type: application/json" \
  -d '{"query": "What makes a great leader?", "history": []}'
```

Expected: Same response as above, but wrapped in an array `[{...}]`.

### Test the Chat UI

1. Open `n8n/n8n_chat.html` in a browser
2. Type a question like "What do TED speakers say about creativity?"
3. You should see:
   - Your message in a blue bubble (right side)
   - A "Searching TED talks..." indicator
   - The AI answer in a dark bubble (left side)
   - An expandable "5 sources retrieved" section with citations

---

## Troubleshooting & Lessons Learned

### Problem: n8n ECONNREFUSED when calling localhost

**Symptom:** n8n HTTP Request node fails with `ECONNREFUSED ::1:5010`

**Cause:** n8n resolves `localhost` to IPv6 `::1`, but Flask only listens on IPv4 `127.0.0.1`

**Fix:** Either:
- Change Flask to `host="0.0.0.0"` (listen on all interfaces), OR
- Use `http://127.0.0.1:5010` instead of `http://localhost:5010` in the n8n workflow

### Problem: n8n webhook returns empty 200 response

**Symptom:** Webhook returns 200 OK but response body is empty (0 bytes)

**Cause:** Complex multi-node workflows with Code nodes and `$('Webhook')` references were failing silently

**Fix:** Simplified to a 3-node workflow (Webhook > HTTP Request > Respond). Moved all logic into the `/rag` endpoint instead of splitting across multiple n8n nodes.

### Problem: Docker image too large for Railway

**Symptom:** Railway build succeeds but deployment FAILS

**Cause:** `pip install sentence-transformers` pulls PyTorch with CUDA (~2GB) on Linux

**Fix:** Install CPU-only PyTorch first:
```dockerfile
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir sentence-transformers ...
```

### Problem: n8n workflow import fails with NOT NULL constraint

**Symptom:** `SQLITE_CONSTRAINT: NOT NULL constraint failed: workflow_entity.id`

**Cause:** The workflow JSON was missing the `"id"` field

**Fix:** Add `"id": "rag-ted-workflow-001"` to the top level of the workflow JSON

### Problem: n8n workflow won't activate via API

**Symptom:** PATCH method returns 405, PUT with `active: true` is ignored

**Fix:** Use the dedicated activation endpoint:
```bash
POST /api/v1/workflows/{id}/activate
```

### Problem: First request is very slow (~30s)

**Cause:** The sentence-transformers model downloads on first use

**Fix:** Pre-download in Dockerfile:
```dockerfile
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"
```

---

## Live URLs

These are the services you get after deploying. Replace the placeholders with your own Railway addresses.

| Service | URL |
|---------|-----|
| n8n Editor | https://YOUR-N8N.up.railway.app |
| n8n Webhook | https://YOUR-N8N.up.railway.app/webhook/rag-chat |
| RAG Endpoint | https://YOUR-RAG-SERVICE.up.railway.app/rag |
| Chat UI | Open `n8n/n8n_chat.html` in a browser |

---------|-----|--------|
| n8n Editor | https://YOUR-N8N.up.railway.app | Running |
| n8n Webhook | https://YOUR-N8N.up.railway.app/webhook/rag-chat | Active |
| RAG Service | https://YOUR-RAG-SERVICE.up.railway.app | Running |
| RAG Endpoint | https://YOUR-RAG-SERVICE.up.railway.app/rag | Active |
| Chat UI | Open `n8n/n8n_chat.html` locally in browser | Static file |

---

## Summary of the Build Process

| Step | What | File | Time |
|------|------|------|------|
| 1 | Ingest 4,005 TED talks into Pinecone (91,309 vectors) | `ingest.py` | ~20 min |
| 2 | Test vector search works | `query.py` | Instant |
| 3 | Build standalone Flask chat app | `app.py` | - |
| 4 | Build RAG microservice for n8n | `embed_server.py` | - |
| 5 | Create n8n workflow (3 nodes) | `n8n_rag_workflow.json` | - |
| 6 | Build dark-themed chat UI | `n8n_chat.html` | - |
| 7 | Deploy n8n + RAG service to Railway | `Dockerfile` | ~10 min |
| 8 | Import workflow, activate, test | API calls | ~5 min |
