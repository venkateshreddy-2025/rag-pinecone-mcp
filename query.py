import os

from dotenv import load_dotenv

load_dotenv()  # before the other imports: HF_HOME (model folder) is read on import

from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")
index = pc.Index(os.getenv("PINECONE_INDEX", "ted-talks"))


def search(query, top_k=5, filter_dict=None):
    embedding = model.encode(query, show_progress_bar=False).tolist()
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

    # Test queries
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

    # Example with metadata filter: only search inside one speaker's talks.
    # (Filters match the whole value. "topics" is stored as one string such as
    # "climate change, science", so {"topics": {"$eq": "science"}} matches nothing.)
    speaker = search("climate change", top_k=1).matches[0].metadata["speaker"]
    print(f"\n{'='*60}")
    print(f"Query with filter (speaker is '{speaker}'):")
    results = search("what can we do about it?", filter_dict={"speaker": {"$eq": speaker}})
    print_results(results)
