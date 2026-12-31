# RAG + Pinecone + MCP, step by step

Ask questions about TED-style talks and get answers with sources. One small project, three ideas:

- **RAG:** find the right text first, then let an LLM answer from it
- **Pinecone:** the vector database that finds text by meaning
- **MCP:** a standard way to plug your search into Claude and other AI apps

```
                 ingest.py (run once)
  talks CSV ──> chunks ──> embeddings ──> Pinecone
                                             │
                        query.py: search by meaning
                                             │
              ┌──────────────────────────────┴───────────────┐
              ▼                                              ▼
   app.py / embed_server.py                            mcp_server.py
   Our code searches, then sends                 Claude decides when to search
   the text to an LLM                            and writes the answer itself
   (needs an OpenAI key)                         (no OpenAI key needed)
```

## Start here: the hands-on tutorial

23 slides in your browser that take you from an empty Pinecone account to Claude using your search. Each chapter has the idea, the code, and a box to try it live. About 45 minutes. You need a free [Pinecone](https://app.pinecone.io) account.

**On a Mac:** download **[RAG-Tutorial.dmg](https://github.com/venkateshreddy-2025/rag-pinecone-mcp/raw/main/mac/RAG-Tutorial.dmg)**, open it, and double-click **RAG Tutorial**. It downloads this code, installs its own copy of Python, and opens the tutorial. You don't need to install anything first.

> The first time, macOS says it could not verify the app. Click **Done**, open **System Settings > Privacy & Security**, scroll down, and click **Open Anyway**. You only do this once.

It needs macOS 13 or newer, about 350 MB of downloads and 1 GB of space. Everything goes into a `RAG-Tutorial` folder in your home folder. To remove it, delete that folder and the app.

**On Windows or Linux:** do steps 1 and 2 below, then run `python tutorial.py`.

The rest of this page is the same project without the slides.

## Setup by hand

You need Python 3.11 or newer.

**1. Get the code and install the packages**

```bash
git clone https://github.com/venkateshreddy-2025/rag-pinecone-mcp.git
cd rag-pinecone-mcp
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

**2. Add your keys**

```bash
cp .env.example .env             # Windows: copy .env.example .env
```

Open `.env` and paste your Pinecone key. An OpenAI key is only needed for the chat apps in part 3.

**3. Load the sample data into Pinecone**

```bash
python ingest.py data/sample_talks.csv
```

This creates the index for you and adds 8 short sample talks (21 chunks).

**4. Check that everything works**

```bash
python check_setup.py
```

Every line should say `PASS`. The last one says `SKIP` if you have no OpenAI key. If the index looks empty, wait 10 seconds and run it again.

## Part 1: Search with Pinecone

```bash
python query.py
```

Look at the scores. "How does climate change affect ocean levels?" finds the right talk by meaning, not by matching words. The last query uses a **metadata filter** to search one speaker only.

Try it: change the questions in `query.py`, or change `CHUNK_SIZE` in `ingest.py`, load the data into a new index (change `PINECONE_INDEX` in `.env`) and compare the results.

## Part 2: MCP, connect it to Claude

`mcp_server.py` shows the three things an MCP server can offer:

| Type | Name | What it does |
|------|------|--------------|
| Tool | `search_talks` | Finds passages by meaning, with an optional speaker filter |
| Tool | `get_talk` | Reads one talk from the start |
| Resource | `ted://index-info` | Says what is in the index |
| Prompt | `compare_speakers` | A ready-made request to compare speakers on a topic |

**Claude Code:** run this inside the project folder, then start `claude`:

```bash
claude mcp add ted-talks -- "$(pwd)/.venv/bin/python" "$(pwd)/mcp_server.py"
```

**Claude Desktop:** open Settings > Developer > Edit Config, add this with your own full paths, and restart Claude:

```json
{
  "mcpServers": {
    "ted-talks": {
      "command": "/full/path/to/rag-pinecone-mcp/.venv/bin/python",
      "args": ["/full/path/to/rag-pinecone-mcp/mcp_server.py"]
    }
  }
}
```

Then ask: *"Use ted-talks to find what makes a great leader, and cite the talks."*

## Part 3: The chat app

Add `OPENAI_API_KEY` to `.env`, then:

```bash
python app.py
```

Open http://localhost:5005. Click "View sources" under an answer to see what was retrieved.

To use another OpenAI-compatible provider, set `OPENAI_BASE_URL` and `LLM_MODEL` in `.env`.

## Part 4 (optional): The same chat through n8n

Install [n8n](https://docs.n8n.io/) (`npm install -g n8n`), then:

```bash
./start_n8n_rag.sh
```

Open `n8n/n8n_chat.html` in a browser. This adds a workflow to your local n8n.

`n8n/n8n_rag_workflow_full.json` does the same with every RAG step as its own n8n node. To run it, unpublish the first workflow (both use the same address), then start n8n with `PINECONE_API_KEY`, `PINECONE_HOST` (your index host, without `https://`) and `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` set as environment variables. `embed_server.py` must be running too.

## Files

| File | What it does |
|------|--------------|
| `tutorial.py`, `tutorial/` | The hands-on tutorial |
| `ingest.py` | Chunks the talks, embeds them, saves them to Pinecone |
| `query.py` | Searches Pinecone |
| `mcp_server.py` | Shares the search with Claude through MCP |
| `app.py`, `templates/` | Chat app in the browser |
| `embed_server.py`, `n8n/`, `start_n8n_rag.sh` | The n8n version |
| `check_setup.py` | Tests every part |
| `Dockerfile` | Runs `embed_server.py` in the cloud |
| `mac/` | The Mac app and the script that builds its DMG |
| `docs/` | Presentation slides and longer guides |

## Data

`data/sample_talks.csv` holds short talks written for this project. The speakers are fictional.

The slides and guides use the full dataset: 4,005 real TED talks, 91,309 chunks. It is not included here. Download `ted_talks_en.csv` from [Kaggle](https://www.kaggle.com/datasets/miguelcorraljr/ted-ultimate-dataset) (non-commercial licence), put it in `data/`, and run `python ingest.py data/ted_talks_en.csv`.

## If something goes wrong

| Problem | Fix |
|---------|-----|
| `PINECONE_API_KEY is empty` | Copy `.env.example` to `.env` and paste your key |
| `401` or `Invalid API Key` | The key is wrong or was deleted. Create a new one |
| Vector dimension error | The index was made with a different model. Use a new `PINECONE_INDEX` name |
| Claude can't see the tools | Use full paths, then restart Claude. Run `python check_setup.py` first |
| The first run is slow | It downloads the embedding model once (about 90 MB) |

**Never commit your `.env` file.** It holds your keys, and `.gitignore` already leaves it out.
