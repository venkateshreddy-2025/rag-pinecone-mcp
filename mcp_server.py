"""MCP server that lets Claude (or any MCP client) search the TED talks in Pinecone.

In app.py, OUR code decides when to search and sends the text to an LLM.
Here it is the other way round: the LLM lives in the client (Claude), and it
decides when to call these tools. So this file needs a Pinecone key, but no
OpenAI key.

The client starts this file itself and talks to it over stdin/stdout, so
never print() to stdout in here.
"""
from mcp.server import MCPServer

mcp = MCPServer("ted-talks", log_level="WARNING")

# query.py loads the embedding model, which can take a while. Each tool imports it
# when it is first called, so the server itself starts fast enough for the client.


# --- Tools: functions the model can decide to call ---

@mcp.tool()
def search_talks(question: str, top_k: int = 5, speaker: str | None = None) -> list[dict]:
    """Search TED talk transcripts by meaning and return the best matching passages.

    Args:
        question: What to look for, in plain language.
        top_k: How many passages to return (1-20).
        speaker: Optional. Only search this speaker's talks (exact full name).
    """
    from query import search

    filter_dict = {"speaker": {"$eq": speaker}} if speaker else None
    results = search(question, top_k=max(1, min(top_k, 20)), filter_dict=filter_dict)
    return [
        {
            "talk_id": int(m.metadata["talk_id"]),
            "title": m.metadata["title"],
            "speaker": m.metadata["speaker"],
            "score": round(m.score, 4),
            "text": m.metadata["text"],
        }
        for m in results.matches
    ]


@mcp.tool()
def get_talk(talk_id: int, max_chars: int = 8000) -> dict[str, str | bool]:
    """Read one talk's transcript from the start, using a talk_id from search_talks.

    Args:
        talk_id: The talk to read.
        max_chars: Stop after this many characters.
    """
    from ingest import CHUNK_OVERLAP
    from query import index

    chunks = []
    for page in index.list(prefix=f"talk_{talk_id}_chunk_", limit=99):
        ids = [getattr(item, "id", item) for item in page]
        chunks += [v.metadata for v in index.fetch(ids=ids).vectors.values()]
    if not chunks:
        raise ValueError(f"No talk with talk_id {talk_id}")

    chunks.sort(key=lambda c: c["chunk_index"])
    # Each chunk repeats the last CHUNK_OVERLAP characters of the one before it.
    text = chunks[0]["text"] + "".join(c["text"][CHUNK_OVERLAP:] for c in chunks[1:])
    return {
        "title": chunks[0]["title"],
        "speaker": chunks[0]["speaker"],
        "topics": chunks[0]["topics"],
        "transcript": text[:max_chars],
        "truncated": len(text) > max_chars,
    }


# --- Resource: read-only data the client can load ---

@mcp.resource("ted://index-info")
def index_info() -> str:
    """What is in the Pinecone index."""
    from ingest import INDEX_NAME
    from query import index

    stats = index.describe_index_stats()
    return f"Index '{INDEX_NAME}': {stats.total_vector_count:,} chunks, {stats.dimension} dimensions."


# --- Prompt: a ready-made request the user can pick ---

@mcp.prompt()
def compare_speakers(topic: str) -> str:
    """Compare what different TED speakers say about a topic."""
    return (
        f"Use search_talks to find what TED speakers say about {topic}. "
        "Pick two or three speakers, compare their views, and cite each talk's title and speaker."
    )


if __name__ == "__main__":
    mcp.run()
