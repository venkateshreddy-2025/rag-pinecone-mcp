import os

from dotenv import load_dotenv

load_dotenv()  # before the other imports: HF_HOME (model folder) is read on import

from flask import Flask, render_template, request, jsonify
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer
from openai import OpenAI

app = Flask(__name__)

# Init clients
pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index(os.getenv("PINECONE_INDEX", "ted-talks"))
embed_model = SentenceTransformer("all-MiniLM-L6-v2")
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY") or "missing")
# Any OpenAI-compatible provider works: set OPENAI_BASE_URL and LLM_MODEL in .env
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4.1-mini")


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
        model=LLM_MODEL,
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
    app.run(host="127.0.0.1", port=5005)
