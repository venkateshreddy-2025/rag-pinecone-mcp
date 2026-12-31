"""Read a talks CSV, chunk the transcripts, embed them and upsert to Pinecone.

    python ingest.py data/sample_talks.csv       # small sample, under a minute
    python ingest.py data/ted_talks_en.csv       # full dataset, 91,309 chunks
"""
import argparse
import ast
import csv
import os

from dotenv import load_dotenv

load_dotenv()  # before the other imports: HF_HOME (model folder) is read on import

from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

INDEX_NAME = os.getenv("PINECONE_INDEX", "ted-talks")
CHUNK_SIZE = 500  # chars per chunk
CHUNK_OVERLAP = 50
BATCH_SIZE = 100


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
    except (ValueError, SyntaxError):
        return []


def read_chunks(csv_path):
    """Yield (vector_id, metadata) for every chunk of every talk."""
    with open(csv_path, "r", encoding="utf-8") as f:
        for row_idx, row in enumerate(csv.DictReader(f)):
            talk_id = row.get("talk_id", str(row_idx))
            topics = parse_topics(row.get("topics", "[]"))
            chunks = chunk_text(row.get("transcript", ""))
            for chunk_idx, chunk in enumerate(chunks):
                yield f"talk_{talk_id}_chunk_{chunk_idx}", {
                    "title": row.get("title", "")[:200],
                    "speaker": row.get("speaker_1", "")[:100],
                    "topics": ", ".join(topics[:10]),
                    "chunk_index": chunk_idx,
                    "total_chunks": len(chunks),
                    "talk_id": int(talk_id) if talk_id.isdigit() else 0,
                    "text": chunk[:1000],
                }


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("csv_path", help="CSV with talk_id, title, speaker_1, topics and transcript columns")
    parser.add_argument("--yes", action="store_true", help="don't ask before adding to an index that already has data")
    args = parser.parse_args()

    pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
    if INDEX_NAME not in [idx.name for idx in pc.list_indexes()]:
        print(f"Creating index '{INDEX_NAME}'...")
        pc.create_index(
            name=INDEX_NAME,
            dimension=384,  # must match the embedding model
            metric="cosine",
            spec={"serverless": {"cloud": "aws", "region": "us-east-1"}},
        )
    index = pc.Index(INDEX_NAME)

    existing = index.describe_index_stats().total_vector_count
    if existing and not args.yes:
        reply = input(f"Index '{INDEX_NAME}' already has {existing:,} vectors. Add to it? [y/N] ")
        if reply.strip().lower() != "y":
            print("Stopped. Nothing was changed.")
            return

    print(f"Chunking {args.csv_path}...")
    chunks = list(read_chunks(args.csv_path))
    print(f"{len(chunks):,} chunks. Embedding and upserting to '{INDEX_NAME}'...")

    model = SentenceTransformer("all-MiniLM-L6-v2")  # 384-dim, fast
    for i in range(0, len(chunks), BATCH_SIZE):
        batch = chunks[i:i + BATCH_SIZE]
        embeddings = model.encode([meta["text"] for _, meta in batch]).tolist()
        index.upsert(vectors=[
            {"id": vec_id, "values": values, "metadata": meta}
            for (vec_id, meta), values in zip(batch, embeddings)
        ])
        print(f"  {min(i + BATCH_SIZE, len(chunks)):,}/{len(chunks):,}")

    print("Done. Pinecone can take a few seconds to show new vectors in its counts.")


if __name__ == "__main__":
    main()
