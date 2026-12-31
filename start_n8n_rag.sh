#!/bin/bash
# Start the TED Talks chatbot with the n8n workflow.
# Usage: ./start_n8n_rag.sh        Stop: Ctrl+C
cd "$(dirname "$0")" || exit 1

PYTHON=.venv/bin/python
[ -x "$PYTHON" ] || PYTHON=python3

wait_for() {  # wait_for NAME URL: wait up to 2 minutes for a server to answer
    for _ in $(seq 60); do
        curl -s -o /dev/null "$2" && { echo "  OK - $1 is running"; return; }
        sleep 2
    done
    echo "  FAIL - $1 did not start. See the .log files in this folder."
    exit 1
}

trap 'trap - EXIT; kill $(jobs -p) 2>/dev/null; exit' EXIT INT TERM  # stop both servers with this script

echo "[1/3] Starting the RAG server on port 5010..."
"$PYTHON" embed_server.py > embed_server.log 2>&1 &
wait_for "RAG server" http://127.0.0.1:5010/

echo "[2/3] Importing the n8n workflow..."
n8n import:workflow --input=n8n/n8n_rag_workflow.json || exit 1
n8n publish:workflow --id=rag-ted-workflow-001 || n8n update:workflow --id=rag-ted-workflow-001 --active=true || exit 1

echo "[3/3] Starting n8n on port 5678..."
n8n start > n8n.log 2>&1 &
wait_for "n8n" http://localhost:5678/healthz

echo ""
echo "  Chat page:   open n8n/n8n_chat.html in your browser"
echo "  n8n editor:  http://localhost:5678"
echo "  Press Ctrl+C to stop both."
wait
