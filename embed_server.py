"""RAG microservice for n8n workflow.
- POST /embed: returns 384-dim vector
- POST /generate: builds context + calls GPT-4.1-mini
- POST /rag: full pipeline (embed + Pinecone + generate) - used by n8n
"""
import os

from dotenv import load_dotenv

load_dotenv()  # before the other imports: HF_HOME (model folder) is read on import

from flask import Flask, request, jsonify
from sentence_transformers import SentenceTransformer
from openai import OpenAI
from pinecone import Pinecone

app = Flask(__name__)
model = SentenceTransformer("all-MiniLM-L6-v2")
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY") or "missing")
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index(os.getenv("PINECONE_INDEX", "ted-talks"))
# Any OpenAI-compatible provider works: set OPENAI_BASE_URL and LLM_MODEL in .env
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4.1-mini")


@app.route("/embed", methods=["POST"])
def embed():
    data = request.json
    text = data.get("text", "")
    vector = model.encode(text).tolist()
    return jsonify({"vector": vector})


@app.route("/generate", methods=["POST"])
def generate():
    data = request.json
    matches = data.get("matches", [])
    query = data.get("query", "")
    history = data.get("history", [])
    answer, sources = _generate(matches, query, history)
    return jsonify({"answer": answer, "sources": sources})


@app.route("/rag", methods=["POST"])
def rag():
    """Full RAG pipeline in one call - used by n8n webhook."""
    data = request.json
    query = data.get("query", "")
    history = data.get("history", [])

    # 1. Embed
    vector = model.encode(query).tolist()

    # 2. Query Pinecone
    results = index.query(vector=vector, top_k=5, include_metadata=True)
    matches = []
    for m in results.matches:
        matches.append({
            "metadata": dict(m.metadata) if m.metadata else {},
            "score": float(m.score),
        })

    # 3. Generate answer
    answer, sources = _generate(matches, query, history)

    return jsonify({"answer": answer, "sources": sources})


def _generate(matches, query, history):
    """Build context from matches and call GPT-4.1-mini."""
    parts = []
    for m in matches:
        meta = m.get("metadata", {})
        parts.append(f'[Talk: "{meta.get("title", "Unknown")}" by {meta.get("speaker", "Unknown")}]\n{meta.get("text", "")}')
    context = "\n\n---\n\n".join(parts)

    sources = []
    for m in matches:
        meta = m.get("metadata", {})
        sources.append({
            "title": meta.get("title", ""),
            "speaker": meta.get("speaker", ""),
            "score": round(m.get("score", 0), 4),
            "text": meta.get("text", "")[:300],
        })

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
        model=LLM_MODEL,
        messages=messages,
        temperature=0.3,
        max_tokens=1000,
    )
    answer = response.choices[0].message.content
    return answer, sources


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5010, debug=False)
