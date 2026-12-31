"""The hands-on tutorial: slides in your browser, with live steps that run the
real code in this folder.

    python tutorial.py
"""
import argparse
import asyncio
import csv
import os
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

from dotenv import load_dotenv, set_key

ROOT = Path(__file__).resolve().parent
ENV_FILE = ROOT / ".env"
SAMPLE_CSV = ROOT / "data" / "sample_talks.csv"
load_dotenv(ENV_FILE)  # before the other imports: HF_HOME (model folder) is read on import

from flask import Flask, Response, jsonify, request, send_from_directory
from werkzeug.serving import make_server

app = Flask(__name__, static_folder=None)
load_lock = threading.Lock()


class StepError(Exception):
    """A problem the student can fix. The message is shown on the slide."""


@app.errorhandler(StepError)
def show_step_error(error):
    return jsonify({"error": str(error)}), 400


@app.errorhandler(Exception)
def show_unexpected_error(error):
    code = getattr(error, "code", None)
    if isinstance(code, int):  # an ordinary HTTP error such as 404
        return jsonify({"error": str(error)}), code
    app.logger.exception("Unexpected error")
    return jsonify({"error": f"{type(error).__name__}: {str(error)[:300]}"}), 500


@app.before_request
def only_this_computer():
    # This page can save keys, so ignore requests that other websites try to send here.
    if request.host.rsplit(":", 1)[0] not in ("127.0.0.1", "localhost"):
        return jsonify({"error": "Open the tutorial on this computer."}), 403
    origin = request.headers.get("Origin")
    if request.method == "POST" and origin not in (None, f"http://{request.host}"):
        return jsonify({"error": "Blocked a request from another website."}), 403


# --- Helpers ---

def index_name():
    return os.getenv("PINECONE_INDEX") or "ted-talks"


def pinecone_client(api_key=None):
    from pinecone import Pinecone
    api_key = api_key or os.getenv("PINECONE_API_KEY")
    if not api_key:
        raise StepError("Add your Pinecone key first (chapter 2).")
    return Pinecone(api_key=api_key)


def count_vectors():
    """Number of vectors in the index, or None if the index doesn't exist yet."""
    pc = pinecone_client()
    if index_name() not in [i.name for i in pc.list_indexes()]:
        return None
    return pc.Index(index_name()).describe_index_stats().total_vector_count


def query_module():
    """query.py connects to Pinecone when it is imported, so import it only when needed."""
    if not count_vectors():
        raise StepError("Your index is empty. Load the sample talks first (chapter 5).")
    with load_lock:
        import query
        return query


def embedding_model():
    if "query" in sys.modules:
        return sys.modules["query"].model
    with load_lock:
        if not hasattr(app, "embedding_model"):
            from sentence_transformers import SentenceTransformer
            app.embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
        return app.embedding_model


def sample_talks():
    with open(SAMPLE_CSV, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def body(*names):
    data = request.get_json()
    values = [str(data.get(name) or "").strip() for name in names]
    if not all(values):
        raise StepError("Please fill in the box first.")
    return values


# --- Slides ---

@app.get("/")
def slides():
    return send_from_directory(ROOT / "tutorial", "index.html")


@app.get("/tutorial/<path:name>")
def slide_files(name):
    return send_from_directory(ROOT / "tutorial", name)


# --- Live steps ---

@app.get("/api/status")
def status():
    vectors, problem = None, None
    if os.getenv("PINECONE_API_KEY"):
        try:
            vectors = count_vectors()
        except Exception as error:
            problem = str(error)[:200]
    return jsonify({
        "pinecone_key": bool(os.getenv("PINECONE_API_KEY")),
        "openai_key": bool(os.getenv("OPENAI_API_KEY")),
        "index": index_name(),
        "vectors": vectors,
        "problem": problem,
        "folder": str(ROOT),
        "python": sys.executable,
    })


@app.post("/api/key")
def save_key():
    name, value = body("name", "value")
    if name == "PINECONE_API_KEY":
        try:
            pinecone_client(value).list_indexes()
        except Exception:
            raise StepError("Pinecone did not accept this key. Copy it again, with no spaces, and retry.")
    elif name == "OPENAI_API_KEY":
        from openai import AuthenticationError, OpenAI
        try:
            OpenAI(api_key=value).models.list()
        except AuthenticationError:
            raise StepError("The provider did not accept this key. Copy it again and retry.")
    else:
        raise StepError("Unknown key name.")

    if not ENV_FILE.exists():
        ENV_FILE.write_text((ROOT / ".env.example").read_text())
    set_key(ENV_FILE, name, value)
    ENV_FILE.chmod(0o600)
    os.environ[name] = value
    for module in ("query", "app"):  # they keep the old key, so load them again when next used
        sys.modules.pop(module, None)
    return jsonify({"ok": True})


@app.get("/api/talks")
def talks():
    return jsonify([{"title": t["title"], "speaker": t["speaker_1"], "text": t["transcript"]} for t in sample_talks()])


@app.post("/api/chunk")
def chunk():
    from ingest import chunk_text
    data = request.get_json()
    size, overlap = int(data["size"]), int(data["overlap"])
    if not 50 <= size <= 2000 or not 0 <= overlap < size:
        raise StepError("The overlap must be smaller than the chunk size.")
    return jsonify(chunk_text(str(data["text"])[:5000], size, overlap))


@app.post("/api/embed")
def embed():
    first, second = body("first", "second")
    a, b = embedding_model().encode([first, second], normalize_embeddings=True, show_progress_bar=False)
    return jsonify({
        "similarity": round(float(a @ b), 3),
        "dimensions": len(a),
        "first": [round(float(x), 3) for x in a[:24]],
        "second": [round(float(x), 3) for x in b[:24]],
    })


@app.post("/api/ingest")
def ingest():
    from ingest import chunk_text
    expected = sum(len(chunk_text(t["transcript"])) for t in sample_talks())
    existing = count_vectors() or 0
    if existing > expected:
        raise StepError(f"Your index '{index_name()}' already has {existing:,} chunks, so there is nothing to load. Go to the next chapter.")

    def run():
        # The same command you would type in a terminal.
        process = subprocess.Popen(
            [sys.executable, "-u", "ingest.py", str(SAMPLE_CSV.relative_to(ROOT)), "--yes"],
            cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
        )
        errors = []
        reader = threading.Thread(target=lambda: errors.extend(process.stderr), daemon=True)
        reader.start()
        yield from process.stdout
        if process.wait() != 0:
            reader.join(timeout=2)
            yield "FAILED: " + (errors[-1].strip() if errors else "see the terminal") + "\n"
            return
        yield "Waiting for Pinecone to show the new vectors...\n"
        for _ in range(30):
            if (count_vectors() or 0) >= expected:
                yield f"READY: {expected} chunks are in '{index_name()}'.\n"
                return
            time.sleep(1)
        yield "READY: loaded. Pinecone is still counting, so wait a moment before you search.\n"

    return Response(run(), mimetype="text/plain")


def found(match):
    m = match.metadata
    return {"title": m["title"], "speaker": m["speaker"], "score": round(match.score, 3), "text": m["text"]}


@app.post("/api/search")
def search():
    question, = body("question")
    speaker = request.get_json().get("speaker")
    results = query_module().search(question, top_k=4, filter_dict={"speaker": {"$eq": speaker}} if speaker else None)
    return jsonify([found(m) for m in results.matches])


@app.post("/api/ask")
def ask():
    question, = body("question")
    query_module()
    with load_lock:
        import app as chat  # app.py: the finished chat app
    matches = chat.retrieve(question, top_k=4)
    context = chat.build_context(matches)
    answer = None
    if os.getenv("OPENAI_API_KEY"):
        answer = chat.generate_answer(question, context, [])
    return jsonify({
        "prompt": f"Answer using ONLY the context below. If it is not enough, say so. Cite the talk title and speaker.\n\n"
                  f"Context from TED Talks:\n\n{context}\n\n---\n\nQuestion: {question}",
        "answer": answer,
        "sources": [found(m) for m in matches],
    })


@app.post("/api/mcp")
def mcp():
    question, = body("question")
    if not count_vectors():
        raise StepError("Your index is empty. Load the sample talks first (chapter 5).")

    async def talk_to_server():
        from mcp import Client, StdioServerParameters
        server = StdioServerParameters(command=sys.executable, args=[str(ROOT / "mcp_server.py")], env=dict(os.environ))
        async with Client(server) as client:
            tools = [{"name": t.name, "description": (t.description or "").split("\n")[0]} for t in (await client.list_tools()).tools]
            result = await client.call_tool("search_talks", {"question": question, "top_k": 2})
            if result.is_error:
                raise StepError(result.content[0].text)
            return {"tools": tools, "result": result.structured_content["result"]}

    return jsonify(asyncio.run(talk_to_server()))


# --- Start ---

def free_port(preferred=5050):
    for port in (preferred, 0):
        with socket.socket() as s:
            try:
                s.bind(("127.0.0.1", port))
                return s.getsockname()[1]
            except OSError:
                continue


def stop_with_parent():
    """Used by the Mac app: stop this server when the app is gone."""
    parent = os.getppid()
    while os.getppid() == parent:
        time.sleep(2)
    os._exit(0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--from-app", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()

    port = free_port()
    url = f"http://127.0.0.1:{port}"
    server = make_server("127.0.0.1", port, app, threaded=True)  # listening from here on
    if args.from_app:
        threading.Thread(target=stop_with_parent, daemon=True).start()
        print(f"@@READY {url}", flush=True)
    else:
        print(f"Tutorial: {url}   (press Ctrl+C to stop)")
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
