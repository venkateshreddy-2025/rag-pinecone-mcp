"""Check every part of the project, one step at a time:  python check_setup.py"""
import asyncio
import os
import sys
import time
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")
QUESTION = "What makes a great leader?"
failed = []


def step(name, check):
    start = time.time()
    try:
        result, detail = "PASS", check()
        if detail.startswith("SKIP"):
            result, detail = "SKIP", detail[5:]
    except Exception as e:
        result, detail = "FAIL", f"{type(e).__name__}: {str(e)[:300]}"
        failed.append(name)
    print(f"[{result}] {name} ({time.time() - start:.1f}s)\n       {detail}")


def check_pinecone():
    if not os.getenv("PINECONE_API_KEY"):
        raise RuntimeError("PINECONE_API_KEY is empty. Copy .env.example to .env and add your key.")
    from query import index
    stats = index.describe_index_stats()
    if not stats.total_vector_count:
        raise RuntimeError("The index is empty. Run: python ingest.py data/sample_talks.csv")
    return f"{stats.total_vector_count:,} vectors, {stats.dimension} dimensions"


def check_search():
    from query import search
    best = search(QUESTION, top_k=3).matches[0]
    return f"'{QUESTION}' -> \"{best.metadata['title']}\" by {best.metadata['speaker']} (score {best.score:.3f})"


async def call_mcp():
    from mcp import Client, StdioServerParameters
    # Start mcp_server.py as a separate process, exactly like Claude does.
    server = StdioServerParameters(command=sys.executable, args=[str(ROOT / "mcp_server.py")], env=dict(os.environ))
    async with Client(server) as client:
        tools = [t.name for t in (await client.list_tools()).tools]
        found = await client.call_tool("search_talks", {"question": QUESTION, "top_k": 2})
        if found.is_error:
            raise RuntimeError(found.content[0].text)
        first = found.structured_content["result"][0]
        talk = await client.call_tool("get_talk", {"talk_id": first["talk_id"]})
        if talk.is_error:
            raise RuntimeError(talk.content[0].text)
        info = (await client.read_resource("ted://index-info")).contents[0].text
        prompts = [p.name for p in (await client.list_prompts()).prompts]
    return (f"tools {tools}, prompts {prompts}\n       resource: {info}\n"
            f"       search_talks -> \"{first['title']}\"; get_talk -> {len(talk.structured_content['transcript']):,} characters")


def check_llm():
    if not os.getenv("OPENAI_API_KEY"):
        return "SKIP OPENAI_API_KEY is empty. Search and MCP work without it; the chat apps need it."
    from app import app
    response = app.test_client().post("/ask", json={"query": QUESTION})
    if response.status_code != 200:
        raise RuntimeError(f"/ask returned {response.status_code}. Check OPENAI_API_KEY and LLM_MODEL in .env.")
    return response.json["answer"][:200]


step("1. Pinecone connection", check_pinecone)
if not failed:
    step("2. Embed + search", check_search)
    step("3. MCP server", lambda: asyncio.run(call_mcp()))
    step("4. Chat answer from the LLM", check_llm)

print("\nSomething failed: " + ", ".join(failed) if failed else "\nAll good.")
sys.exit(1 if failed else 0)
