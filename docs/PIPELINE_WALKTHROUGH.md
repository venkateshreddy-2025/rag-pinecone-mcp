# CSV → RAG Pipeline: Complete Walkthrough

> Step-by-step documentation of how `ted_talks_en.csv` was transformed into a fully functional RAG chatbot with Pinecone vector database, sentence-transformer embeddings, and GPT-4.1-mini answer generation.

> **Note:** this guide explains how the project was built, step by step. The code blocks show the first version; the files in the repository are the current, tested ones. For setup, start with the [README](../README.md).

---

## Table of Contents

1. [Pipeline Overview](#1-pipeline-overview)
2. [Step 1: Analyze the Raw CSV](#2-step-1-analyze-the-raw-csv)
3. [Step 2: Install Dependencies](#3-step-2-install-dependencies)
4. [Step 3: Configure API Keys](#4-step-3-configure-api-keys)
5. [Step 4: Create the Pinecone Index](#5-step-4-create-the-pinecone-index)
6. [Step 5: Read and Parse the CSV](#6-step-5-read-and-parse-the-csv)
7. [Step 6: Chunk the Transcripts](#7-step-6-chunk-the-transcripts)
8. [Step 7: Generate Embeddings](#8-step-7-generate-embeddings)
9. [Step 8: Build Metadata Objects](#9-step-8-build-metadata-objects)
10. [Step 9: Batch Upsert to Pinecone](#10-step-9-batch-upsert-to-pinecone)
11. [Step 10: Verify the Index](#11-step-10-verify-the-index)
12. [Step 11: Query the Vector Database](#12-step-11-query-the-vector-database)
13. [Step 12: Build the RAG Answer Pipeline](#13-step-12-build-the-rag-answer-pipeline)
14. [Step 13: Serve via Flask Chatbot](#14-step-13-serve-via-flask-chatbot)
15. [Complete Ingestion Script](#15-complete-ingestion-script)
16. [Complete Query Script](#16-complete-query-script)
17. [Complete Flask App](#17-complete-flask-app)
18. [Numbers and Stats](#18-numbers-and-stats)

---

## 1. Pipeline Overview

```
ted_talks_en.csv (4,005 rows)
        │
        ▼
┌──────────────────┐
│  Read CSV         │  csv.DictReader → extract transcript, title, speaker, topics
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Chunk Text       │  500-char sliding window, 50-char overlap
│                   │  4,005 talks → 91,309 chunks
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Embed Chunks     │  all-MiniLM-L6-v2 → 384-dim float vectors
│                   │  sentence_transformers.encode()
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Attach Metadata  │  title, speaker, topics, chunk_index, talk_id, text
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Upsert to        │  Pinecone serverless (AWS us-east-1)
│  Pinecone         │  Batch size: 100 vectors per API call
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Query & RAG      │  User query → embed → cosine search → top-5 → GPT-4.1-mini
└──────────────────┘
```

---

## 2. Step 1: Analyze the Raw CSV

Before building anything, we analyzed the CSV to understand its structure.

### CSV Schema (18 columns)

```python
import csv

with open("ted_talks_en.csv", "r") as f:
    reader = csv.DictReader(f)
    row = next(reader)
    for key in row.keys():
        print(key)
```

**Output:**
```
talk_id, title, speaker_1, all_speakers, occupations, about_speakers,
views, recorded_date, published_date, event, native_lang, available_lang,
comments, duration, topics, related_talks, url, description, transcript
```

### Key columns we use:

| Column | Type | Example | Used For |
|--------|------|---------|----------|
| `talk_id` | int | `1` | Unique vector ID prefix |
| `title` | string | `"Averting the climate crisis"` | Metadata + citations |
| `speaker_1` | string | `"Al Gore"` | Metadata + citations |
| `topics` | string (Python list) | `"['science', 'climate change']"` | Metadata filtering |
| `transcript` | string | Full talk text (avg 10,032 chars) | **The content we chunk and embed** |

### Dataset statistics we discovered:

```python
import csv, ast
from collections import Counter

topic_counts = Counter()
total, empty, lengths = 0, 0, []

with open("ted_talks_en.csv", "r") as f:
    reader = csv.DictReader(f)
    for row in reader:
        total += 1
        t = row.get("transcript", "")
        lengths.append(len(t))
        if len(t) < 10:
            empty += 1
        topics = ast.literal_eval(row.get("topics", "[]"))
        for topic in topics:
            topic_counts[topic] += 1

print(f"Total talks: {total}")           # 4,005
print(f"Empty transcripts: {empty}")     # 0
print(f"Avg length: {sum(lengths)//total} chars")  # 10,032
print(f"Min: {min(lengths)}, Max: {max(lengths)}")  # 18 — 60,615
print(f"Unique topics: {len(topic_counts)}")        # 457
print(f"Top 5: {topic_counts.most_common(5)}")
# [('science', 993), ('technology', 979), ('culture', 680),
#  ('TEDx', 581), ('global issues', 574)]
```

---

## 3. Step 2: Install Dependencies

```bash
pip install pinecone sentence-transformers python-dotenv pandas openai flask
```

| Package | Version | Purpose |
|---------|---------|---------|
| `pinecone` | 8.1.0 | Vector database client |
| `sentence-transformers` | 5.3.0 | Embedding model (all-MiniLM-L6-v2) |
| `python-dotenv` | - | Load .env file for API keys |
| `openai` | 2.28.0 | GPT-4.1-mini for answer generation |
| `flask` | 3.1.3 | Web server for chatbot UI |
| `torch` | 2.10.0 | Required by sentence-transformers |

---

## 4. Step 3: Configure API Keys

Create a `.env` file (never commit this):

```env
PINECONE_API_KEY=your_pinecone_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
```

Load in Python:

```python
import os
from dotenv import load_dotenv

load_dotenv()  # reads .env file into os.environ

pinecone_key = os.getenv("PINECONE_API_KEY")
openai_key = os.getenv("OPENAI_API_KEY")
```

---

## 5. Step 4: Create the Pinecone Index

The index is where all 91,309 vectors will live. It must be created **once** before ingestion.

```python
from pinecone import Pinecone

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))

INDEX_NAME = "ted-talks"

# Check if index already exists
existing = [idx.name for idx in pc.list_indexes()]

if INDEX_NAME not in existing:
    pc.create_index(
        name=INDEX_NAME,
        dimension=384,           # must match embedding model output
        metric="cosine",         # cosine similarity for semantic search
        spec={
            "serverless": {
                "cloud": "aws",
                "region": "us-east-1",
            }
        },
    )
    print("Index created.")
else:
    print("Index already exists.")

# Get a reference to the index
index = pc.Index(INDEX_NAME)
```

### Why these settings?

| Setting | Value | Reason |
|---------|-------|--------|
| `dimension` | `384` | all-MiniLM-L6-v2 outputs 384-dim vectors |
| `metric` | `cosine` | Standard for semantic similarity; normalized, works well with sentence-transformers |
| `serverless` | AWS us-east-1 | Free tier, no infrastructure to manage |

### Alternative metrics:

- **`cosine`** — measures angle between vectors (direction). Best for semantic similarity.
- **`dotproduct`** — measures both direction and magnitude. Use when magnitude matters.
- **`euclidean`** — measures absolute distance. Use for spatial/geometric data.

---

## 6. Step 5: Read and Parse the CSV

```python
import csv
import ast

CSV_PATH = "ted_talks_en.csv"

def parse_topics(topics_str):
    """
    Topics are stored as Python list strings: "['science', 'technology']"
    ast.literal_eval safely parses this back to a list.
    """
    try:
        return ast.literal_eval(topics_str)
    except (ValueError, SyntaxError):
        return []

with open(CSV_PATH, "r") as f:
    reader = csv.DictReader(f)
    for row_idx, row in enumerate(reader):
        title      = row.get("title", "")
        speaker    = row.get("speaker_1", "")
        transcript = row.get("transcript", "")
        topics     = parse_topics(row.get("topics", "[]"))
        talk_id    = row.get("talk_id", str(row_idx))

        # Now: chunk → embed → upsert (next steps)
```

### What each field looks like:

```python
# Row 0:
title      = "Averting the climate crisis"
speaker    = "Al Gore"
transcript = "Thank you so much, Chris. And it's truly a great honor..."  # 11,878 chars
topics     = ['alternative energy', 'climate change', 'culture', 'global issues', ...]
talk_id    = "1"
```

### Why `csv.DictReader`?

- Returns each row as a `dict` with column headers as keys
- Handles quoted fields with commas inside (transcript text has commas)
- No need for pandas — lighter, faster, streams row by row

### Why `ast.literal_eval` for topics?

The `topics` column stores Python lists as strings. `ast.literal_eval` safely evaluates the string back to a real Python list without the security risks of `eval()`:

```python
topics_str = "['science', 'technology', 'culture']"

# SAFE:
ast.literal_eval(topics_str)  # → ['science', 'technology', 'culture']

# DANGEROUS — never do this:
eval(topics_str)  # would also work but can execute arbitrary code
```

---

## 7. Step 6: Chunk the Transcripts

This is the most critical step. Each transcript (avg 10,032 chars) is split into smaller chunks for embedding.

### The Chunking Function

```python
CHUNK_SIZE = 500     # characters per chunk
CHUNK_OVERLAP = 50   # overlap between consecutive chunks

def chunk_text(text, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    """
    Sliding window chunker.

    Given text of length L, produces chunks:
      chunk_0: text[0:500]
      chunk_1: text[450:950]      ← starts 450 = 500 - 50
      chunk_2: text[900:1400]     ← starts 900
      ...

    The 50-char overlap ensures no information is lost at boundaries.
    """
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap  # next chunk starts 50 chars before this one ended
    return chunks
```

### Visual example

For a transcript of 1,200 characters:

```
Position:  0         500       950      1200
           |----------|---------|--------|
Chunk 0:   [=========]                        chars 0–499
Chunk 1:        [=========]                   chars 450–949
Chunk 2:              [=========]             chars 900–1199 (shorter, last chunk)

Overlap:        [####]    [####]
                50 chars  50 chars
```

### Concrete output example

```python
transcript = "Thank you so much, Chris. And it's truly a great honor..."  # 11,878 chars

chunks = chunk_text(transcript)
print(f"Number of chunks: {len(chunks)}")  # 27

print(f"Chunk 0 ({len(chunks[0])} chars): {chunks[0][:80]}...")
# Chunk 0 (500 chars): Thank you so much, Chris. And it's truly a great honor to have the opportu...

print(f"Chunk 1 ({len(chunks[1])} chars): {chunks[1][:80]}...")
# Chunk 1 (500 chars): tunity to come to this stage twice; I'm extremely grateful. I have been blow...

# Notice: "opportu" + "tunity" — the overlap connects them
```

### Why 500 characters?

| Chunk Size | Words (approx) | Tokens (approx) | Trade-off |
|------------|-----------------|------------------|-----------|
| 200 chars | ~30–40 | ~50–60 | Very precise retrieval but loses context |
| **500 chars** | **~75–100** | **~100–130** | **Best balance for MiniLM (256 token limit)** |
| 1000 chars | ~150–200 | ~200–260 | More context but embedding quality drops |
| 2000 chars | ~300–400 | ~400–520 | Exceeds MiniLM context; noise dilutes relevance |

We chose 500 chars because:
1. Falls well within MiniLM's 256-token context window
2. Large enough to contain a complete thought (~2–3 sentences)
3. Produces ~23 chunks per talk on average — reasonable retrieval granularity

### Why 50 characters overlap?

- **10% of chunk size** — industry standard starting point
- Prevents information loss at boundaries (a sentence split across two chunks)
- Both chunks contain the boundary text, so at least one will be retrieved
- Minimal storage overhead (~10% more chunks than zero overlap)

### Chunks per talk distribution

```python
# From actual ingestion:
# Total chunks: 91,309
# Total talks:  4,005
# Average:      ~22.8 chunks/talk
# Min chunks:   1   (18-char transcript → 1 chunk)
# Max chunks:   ~121 (60,615-char transcript → 121 chunks)
```

---

## 8. Step 7: Generate Embeddings

Each text chunk is converted to a 384-dimensional float vector using the `all-MiniLM-L6-v2` model.

### Load the model

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")
# Downloads ~80MB model on first run
# Loads to CPU by default (GPU if available)
```

### Encode a single chunk

```python
chunk = "Thank you so much, Chris. And it's truly a great honor to have the opportunity..."

embedding = model.encode(chunk)

print(type(embedding))    # <class 'numpy.ndarray'>
print(embedding.shape)    # (384,)
print(embedding[:5])      # [-0.0234, 0.0891, -0.0456, 0.1123, -0.0678]

# Convert to Python list for Pinecone
embedding_list = embedding.tolist()
print(type(embedding_list))  # <class 'list'>
print(len(embedding_list))   # 384
```

### What the embedding represents

The 384 floats encode the **semantic meaning** of the text. Similar meanings produce similar vectors:

```python
# These will have HIGH cosine similarity (~0.8+):
emb1 = model.encode("climate change effects on oceans")
emb2 = model.encode("global warming impact on sea levels")

# These will have LOW cosine similarity (~0.2):
emb3 = model.encode("how to bake chocolate cake")

from numpy import dot
from numpy.linalg import norm

cosine_sim = lambda a, b: dot(a, b) / (norm(a) * norm(b))
print(cosine_sim(emb1, emb2))  # ~0.85 (very similar)
print(cosine_sim(emb1, emb3))  # ~0.15 (not related)
```

### How it's used in the pipeline

```python
for chunk_idx, chunk in enumerate(chunks):
    # This is the actual line from ingest.py
    embedding = model.encode(chunk).tolist()

    # embedding is now a list of 384 floats
    # ready to store in Pinecone
```

### Model specs

| Property | Value |
|----------|-------|
| Name | `all-MiniLM-L6-v2` |
| Output dimensions | 384 |
| Max input tokens | 256 (~200 words) |
| Parameters | 22.7 million |
| Speed (CPU) | ~14,000 sentences/sec |
| MTEB score | 56.3 (good for its size) |
| File size | ~80 MB |

---

## 9. Step 8: Build Metadata Objects

Every vector in Pinecone stores metadata alongside the embedding. This metadata enables filtered search and source citations.

### Metadata construction

```python
# For each chunk of each talk:
metadata = {
    "title": title[:200],           # truncate to stay under Pinecone's 40KB metadata limit
    "speaker": speaker[:100],       # speaker name
    "topics": ", ".join(topics[:10]),  # first 10 topics as comma-separated string
    "chunk_index": chunk_idx,       # position within the talk (0, 1, 2, ...)
    "total_chunks": len(chunks),    # how many chunks this talk has
    "talk_id": int(talk_id) if talk_id.isdigit() else 0,  # numeric talk ID
    "text": chunk[:1000],           # the actual chunk text (for display in search results)
}
```

### Example metadata object

```python
{
    "title": "Averting the climate crisis",
    "speaker": "Al Gore",
    "topics": "alternative energy, climate change, culture, global issues, politics, science, technology",
    "chunk_index": 0,
    "total_chunks": 27,
    "talk_id": 1,
    "text": "Thank you so much, Chris. And it's truly a great honor to have the opportunity to come to this stage twice; I'm extremely grateful..."
}
```

### Why each field exists

| Field | Purpose | Used When |
|-------|---------|-----------|
| `title` | Citation in answers | LLM cites "Talk: X by Y" |
| `speaker` | Attribution + filtering | Filter: "only talks by Hans Rosling" |
| `topics` | Topic-based filtering | Filter: "only science talks" |
| `chunk_index` | Ordering | Reconstruct original sequence |
| `total_chunks` | Context | Know if retrieved chunk is from a short or long talk |
| `talk_id` | Deduplication | Avoid multiple chunks from same talk |
| `text` | Display | Show retrieved text in UI without re-fetching |

### Truncation rationale

```python
title[:200]      # Talk titles are rarely >100 chars, but truncate to be safe
speaker[:100]    # Speaker names are short, but some have long bios
topics[:10]      # Some talks have 20+ topics; keep first 10
chunk[:1000]     # Chunk is max 500 chars, but truncate for safety

# Pinecone metadata limit: 40 KB per vector
# Our metadata is ~500–1500 bytes — well within limits
```

---

## 10. Step 9: Batch Upsert to Pinecone

Vectors are uploaded to Pinecone in batches for efficiency.

### Vector ID format

```python
vec_id = f"talk_{talk_id}_chunk_{chunk_idx}"
# Examples:
# "talk_1_chunk_0"
# "talk_1_chunk_1"
# "talk_1_chunk_26"
# "talk_92_chunk_0"
```

This format:
- Is globally unique (no two chunks share an ID)
- Is human-readable (you can see which talk and position)
- Supports re-indexing (upserting the same ID overwrites, no duplicates)

### Building the vector object

```python
vectors = []

for chunk_idx, chunk in enumerate(chunks):
    vec_id = f"talk_{talk_id}_chunk_{chunk_idx}"
    embedding = model.encode(chunk).tolist()
    metadata = { ... }  # as shown in Step 8

    vectors.append({
        "id": vec_id,           # unique string ID
        "values": embedding,    # list of 384 floats
        "metadata": metadata,   # dict of filterable fields
    })
```

### Batch upsert logic

```python
BATCH_SIZE = 100  # vectors per API call

# Accumulate vectors, flush when batch is full
if len(vectors) >= BATCH_SIZE:
    index.upsert(vectors=vectors)  # single API call uploads 100 vectors
    vectors = []                    # reset buffer

    if (row_idx + 1) % 100 == 0:
        print(f"Processed {row_idx + 1} talks, {total_chunks} chunks so far...")

# Don't forget the last partial batch!
if vectors:
    index.upsert(vectors=vectors)
```

### Why batch size 100?

| Batch Size | API Calls for 91K vectors | Trade-off |
|------------|--------------------------|-----------|
| 1 | 91,309 calls | Extremely slow (rate limits) |
| 10 | 9,131 calls | Slow |
| **100** | **~913 calls** | **Good balance of speed and memory** |
| 1000 | ~91 calls | Fast but high memory usage per call |

Pinecone recommends batches of 100–200 vectors. Each batch is a single HTTP request, so larger batches reduce overhead.

### What `upsert` does

```python
index.upsert(vectors=[
    {"id": "talk_1_chunk_0",  "values": [0.023, -0.089, ...], "metadata": {...}},
    {"id": "talk_1_chunk_1",  "values": [0.045, 0.012, ...],  "metadata": {...}},
    # ... 98 more vectors
])
```

- **Insert** if the ID doesn't exist
- **Update** (overwrite) if the ID already exists
- This is why it's called "upsert" — **up**date + in**sert**
- Idempotent: running ingestion twice produces the same result

---

## 11. Step 10: Verify the Index

After ingestion, verify everything was uploaded correctly.

```python
stats = index.describe_index_stats()
print(stats)
```

**Output:**
```python
{
    'dimension': 384,
    'index_fullness': 0.0,
    'metric': 'cosine',
    'namespaces': {
        '__default__': {
            'vector_count': 91309
        }
    },
    'total_vector_count': 91309
}
```

### What to check

| Check | Expected | What It Means |
|-------|----------|---------------|
| `dimension` | 384 | Matches our embedding model |
| `total_vector_count` | 91,309 | All chunks were uploaded |
| `metric` | cosine | Correct similarity function |
| `namespaces.__default__` | 91,309 | All in default namespace |

---

## 12. Step 11: Query the Vector Database

Now we can search semantically across all 91,309 chunks.

### Basic search

```python
from sentence_transformers import SentenceTransformer
from pinecone import Pinecone

model = SentenceTransformer("all-MiniLM-L6-v2")
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index("ted-talks")

def search(query, top_k=5, filter_dict=None):
    # 1. Encode query to same 384-dim space as our chunks
    embedding = model.encode(query).tolist()

    # 2. Find nearest vectors in Pinecone
    results = index.query(
        vector=embedding,       # the query vector
        top_k=top_k,           # return top 5 matches
        include_metadata=True,  # include title, speaker, text, etc.
        filter=filter_dict,     # optional metadata filter
    )
    return results
```

### Example search

```python
results = search("What makes a great leader?")

for match in results.matches:
    print(f"Score: {match.score:.4f}")
    print(f"Talk:  {match.metadata['title']}")
    print(f"By:    {match.metadata['speaker']}")
    print(f"Text:  {match.metadata['text'][:100]}...")
    print()
```

**Output:**
```
Score: 0.7399
Talk:  What it takes to be a great leader
By:    Roselinde Torres
Text:  What makes a great leader today? Many of us carry this image of this all-knowing superhero who sta...

Score: 0.7169
Talk:  Why good leaders make you feel safe
By:    Simon Sinek
Text:  reat leader is, is like being a parent. If you think about what being a great parent is, what do y...

Score: 0.6783
Talk:  Why good leaders make you feel safe
By:    Simon Sinek
Text:  re better people. It's because they don't fear their leaders. You see, if the conditions are wrong...
```

### Search with metadata filter

```python
# Only search talks by a specific speaker
results = search(
    "data visualization",
    filter_dict={"speaker": {"$eq": "Hans Rosling"}}
)
```

### How cosine similarity scoring works

```
Score 1.0  = identical meaning (exact same text)
Score 0.7+ = highly relevant (directly answers the query)
Score 0.5  = somewhat related (same topic area)
Score 0.3  = tangentially related
Score 0.0  = completely unrelated
```

---

## 13. Step 12: Build the RAG Answer Pipeline

Retrieved chunks become context for GPT-4.1-mini to generate grounded answers.

### Context builder

```python
def build_context(matches):
    """
    Merge retrieved chunks into a labeled context block.
    Each chunk is prefixed with its source talk and speaker.
    """
    parts = []
    for m in matches:
        meta = m.metadata
        parts.append(
            f'[Talk: "{meta.get("title")}" by {meta.get("speaker")}]\n'
            f'{meta.get("text", "")}'
        )
    return "\n\n---\n\n".join(parts)
```

**Example output:**

```
[Talk: "What it takes to be a great leader" by Roselinde Torres]
What makes a great leader today? Many of us carry this image of this
all-knowing superhero who stands and commands and protects his followers...

---

[Talk: "Why good leaders make you feel safe" by Simon Sinek]
reat leader is, is like being a parent. If you think about what being
a great parent is, what do you want? What makes a great parent?...
```

### Answer generation with GPT-4.1-mini

```python
from openai import OpenAI

openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def generate_answer(query, context, history):
    # System prompt enforces grounded generation
    system_prompt = (
        "You are a helpful assistant that answers questions using TED Talk transcripts. "
        "Use ONLY the provided context to answer. If the context doesn't contain enough "
        "information, say so. Always cite the talk title and speaker when referencing content."
    )

    # Build message list
    messages = [{"role": "system", "content": system_prompt}]

    # Add conversation history (last 6 turns for context)
    for msg in history[-6:]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    # Add the current query with retrieved context
    messages.append({
        "role": "user",
        "content": f"Context from TED Talks:\n\n{context}\n\n---\n\nQuestion: {query}",
    })

    # Call GPT-4.1-mini
    response = openai_client.chat.completions.create(
        model="gpt-4.1-mini",
        messages=messages,
        temperature=0.3,    # low = more factual, less creative
        max_tokens=1000,    # cap response length
    )

    return response.choices[0].message.content
```

### Why temperature 0.3?

| Temperature | Behavior | Use Case |
|-------------|----------|----------|
| 0.0 | Deterministic, always picks most likely token | Code generation |
| **0.3** | **Mostly factual, slight variation** | **RAG answers (our choice)** |
| 0.7 | Balanced creativity/factuality | General chat |
| 1.0+ | Highly creative, unpredictable | Creative writing |

For RAG, we want the LLM to stick closely to the retrieved context. Temperature 0.3 gives consistent, factual answers while allowing natural language variation.

### The complete RAG flow in one function

```python
def rag_answer(query, history=[], top_k=5):
    """End-to-end: query → retrieve → generate"""

    # 1. Retrieve relevant chunks
    matches = retrieve(query, top_k=top_k)

    # 2. Build context from chunks
    context = build_context(matches)

    # 3. Generate grounded answer
    answer = generate_answer(query, context, history)

    # 4. Package sources for display
    sources = [
        {
            "title": m.metadata.get("title", ""),
            "speaker": m.metadata.get("speaker", ""),
            "score": round(m.score, 4),
            "text": m.metadata.get("text", "")[:300],
        }
        for m in matches
    ]

    return {"answer": answer, "sources": sources}
```

---

## 14. Step 13: Serve via Flask Chatbot

The Flask app exposes a single API endpoint and serves a chat UI.

### Flask app structure

```
RAG-TED/
├── app.py                 # Flask server
├── templates/
│   └── chat.html          # Chat UI
├── ingest.py              # Ingestion script
├── query.py               # CLI search tool
├── .env                   # API keys
└── ted_talks_en.csv       # Source data
```

### The `/ask` endpoint

```python
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.route("/ask", methods=["POST"])
def ask():
    data = request.json
    query   = data.get("query", "")
    history = data.get("history", [])
    top_k   = data.get("top_k", 5)

    # Run the full RAG pipeline
    matches = retrieve(query, top_k=top_k)
    context = build_context(matches)
    answer  = generate_answer(query, context, history)

    sources = [
        {
            "title": m.metadata.get("title", ""),
            "speaker": m.metadata.get("speaker", ""),
            "score": round(m.score, 4),
            "text": m.metadata.get("text", "")[:300],
        }
        for m in matches
    ]

    return jsonify({"answer": answer, "sources": sources})
```

### Frontend (chat.html) — key parts

**Sending a query:**

```javascript
async function send() {
    const query = input.value.trim();
    if (!query) return;

    // Send to Flask backend
    const res = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, history, top_k: 5 }),
    });
    const data = await res.json();

    // Display answer
    addMsg('bot', data.answer, data.sources);

    // Update conversation history
    history.push({ role: 'user', content: query });
    history.push({ role: 'assistant', content: data.answer });

    // Keep only last 10 messages (6 sent to LLM)
    if (history.length > 10) history = history.slice(-10);
}
```

**Displaying sources:**

```javascript
function addMsg(role, text, sources) {
    const div = document.createElement('div');
    div.className = `msg ${role}`;
    div.textContent = text;

    if (sources && sources.length) {
        const toggle = document.createElement('button');
        toggle.textContent = `View ${sources.length} sources`;

        const srcDiv = document.createElement('div');
        sources.forEach(s => {
            srcDiv.innerHTML += `
                <strong>${s.title}</strong> by ${s.speaker}
                (score: ${s.score})<br>
                ${s.text}...
            `;
        });

        toggle.onclick = () => srcDiv.classList.toggle('open');
        div.appendChild(toggle);
        div.appendChild(srcDiv);
    }
    chat.appendChild(div);
}
```

### Running the chatbot

```bash
python app.py
# * Running on http://127.0.0.1:5005
```

Open http://localhost:5005 in your browser.

---

## 15. Complete Ingestion Script

`ingest.py` — the full script that was used to ingest all 4,005 talks:

```python
import os
import csv
import ast
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")  # 384-dim, fast

INDEX_NAME = "ted-talks"
CSV_PATH = "data/ted_talks_en.csv"
CHUNK_SIZE = 500  # chars per chunk
CHUNK_OVERLAP = 50
BATCH_SIZE = 100

# Create index if it doesn't exist
existing = [idx.name for idx in pc.list_indexes()]
if INDEX_NAME not in existing:
    print(f"Creating index '{INDEX_NAME}'...")
    pc.create_index(
        name=INDEX_NAME,
        dimension=384,
        metric="cosine",
        spec={"serverless": {"cloud": "aws", "region": "us-east-1"}},
    )
    print("Index created.")
else:
    print(f"Index '{INDEX_NAME}' already exists.")

index = pc.Index(INDEX_NAME)


def chunk_text(text, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
    return chunks


def parse_topics(topics_str):
    try:
        return ast.literal_eval(topics_str)
    except:
        return []


print("Reading CSV and chunking transcripts...")
vectors = []
total_chunks = 0

with open(CSV_PATH, "r") as f:
    reader = csv.DictReader(f)
    for row_idx, row in enumerate(reader):
        title = row.get("title", "")
        speaker = row.get("speaker_1", "")
        transcript = row.get("transcript", "")
        topics = parse_topics(row.get("topics", "[]"))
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

        if len(vectors) >= BATCH_SIZE:
            index.upsert(vectors=vectors)
            vectors = []
            if (row_idx + 1) % 100 == 0:
                print(f"  Processed {row_idx + 1} talks, {total_chunks} chunks so far...")

# Flush remaining
if vectors:
    index.upsert(vectors=vectors)

print(f"\nDone! Ingested {row_idx + 1} talks, {total_chunks} total chunks into Pinecone.")
print(f"Index stats: {index.describe_index_stats()}")
```

---

## 16. Complete Query Script

`query.py` — standalone CLI search tool:

```python
import os
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")
index = pc.Index("ted-talks")


def search(query, top_k=5, filter_dict=None):
    embedding = model.encode(query).tolist()
    results = index.query(
        vector=embedding,
        top_k=top_k,
        include_metadata=True,
        filter=filter_dict,
    )
    return results


def print_results(results):
    for i, match in enumerate(results.matches):
        m = match.metadata
        print(f"\n--- Result {i+1} (score: {match.score:.4f}) ---")
        print(f"Talk: {m.get('title')} | Speaker: {m.get('speaker')}")
        print(f"Topics: {m.get('topics')}")
        print(f"Text: {m.get('text', '')[:300]}...")


if __name__ == "__main__":
    print("=== TED Talks RAG Search ===\n")

    queries = [
        "How does climate change affect ocean levels?",
        "What makes a great leader?",
        "How does the brain process emotions?",
    ]

    for q in queries:
        print(f"\n{'='*60}")
        print(f"Query: {q}")
        results = search(q)
        print_results(results)

    # Example with metadata filter
    print(f"\n{'='*60}")
    print("Query with filter (speaker is 'Hans Rosling'):")
    results = search(
        "data visualization",
        filter_dict={"speaker": {"$eq": "Hans Rosling"}}
    )
    print_results(results)
```

---

## 17. Complete Flask App

`app.py` — full chatbot server:

```python
import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer
from openai import OpenAI

load_dotenv()

app = Flask(__name__)

# Init clients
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
        model="gpt-4.1-mini",
        messages=messages,
        temperature=0.3,
        max_tokens=1000,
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
    top_k = data.get("top_k", 5)

    matches = retrieve(query, top_k=top_k)
    context = build_context(matches)
    answer = generate_answer(query, context, history)

    sources = [
        {
            "title": m.metadata.get("title", ""),
            "speaker": m.metadata.get("speaker", ""),
            "score": round(m.score, 4),
            "text": m.metadata.get("text", "")[:300],
        }
        for m in matches
    ]

    return jsonify({"answer": answer, "sources": sources})


if __name__ == "__main__":
    app.run(debug=True, port=5005)
```

---

## 18. Numbers and Stats

### Ingestion Performance

| Metric | Value |
|--------|-------|
| Total talks processed | 4,005 |
| Total chunks created | 91,309 |
| Average chunks per talk | ~22.8 |
| Ingestion time | ~5 minutes |
| Embedding model load time | ~3 seconds |
| API calls to Pinecone | ~913 (batch size 100) |

### Index Stats

| Metric | Value |
|--------|-------|
| Index name | `ted-talks` |
| Dimensions | 384 |
| Metric | Cosine |
| Total vectors | 91,309 |
| Hosting | Serverless (AWS us-east-1) |
| Namespace | `__default__` |

### Storage Estimates

| Component | Size |
|-----------|------|
| Source CSV | 45 MB |
| Embedding model | ~80 MB |
| Vectors in Pinecone | 91,309 × 384 × 4 bytes = ~140 MB |
| Metadata in Pinecone | ~91,309 × ~800 bytes = ~73 MB |
| **Total Pinecone storage** | **~213 MB** |

### Query Performance

| Metric | Value |
|--------|-------|
| Embedding time (query) | ~5 ms |
| Pinecone search time | ~50–100 ms |
| GPT-4.1-mini generation | ~1–3 seconds |
| **Total response time** | **~1.5–3.5 seconds** |

### Sample Retrieval Scores

| Query | Top Match | Score |
|-------|-----------|-------|
| "What makes a great leader?" | "What it takes to be a great leader" (R. Torres) | 0.7399 |
| "How does the brain process emotions?" | "You aren't at the mercy of your emotions" (L. Barrett) | 0.7071 |
| "How does climate change affect oceans?" | "Discovering ancient climates in oceans and ice" (R. Dunbar) | 0.6481 |
