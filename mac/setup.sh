#!/bin/bash
# Runs inside the RAG Tutorial app. Downloads the code, installs a private Python
# next to it, and starts the tutorial. Everything stays in one folder, so removing
# the tutorial means deleting that folder.
#
# The app reads the lines that start with @@.
set -o pipefail

HOME_DIR="${RAG_TUTORIAL_HOME:-$HOME/RAG-Tutorial}"
CODE_ZIP="${RAG_TUTORIAL_ZIP:-https://github.com/venkateshreddy-2025/rag-pinecone-mcp/archive/refs/heads/main.zip}"
UV_VERSION=0.14.0
TOOLS="$HOME_DIR/.tools"

export UV_PYTHON_INSTALL_DIR="$TOOLS/python"
export UV_CACHE_DIR="$TOOLS/cache"
export UV_NO_CONFIG=1
export HF_HOME="$TOOLS/models"
export HF_HUB_DISABLE_TELEMETRY=1
unset PYTHONPATH PYTHONHOME VIRTUAL_ENV

step() { echo "@@STEP $1"; }
fail() { echo "@@FAIL $1"; exit 1; }

# If the app is closed during setup, stop the download or install that is running.
trap 'kill $(jobs -p) 2>/dev/null; exit 1' TERM INT
run() { "$@" & wait $!; }

download() { run curl -fL --retry 3 --connect-timeout 20 -sS -o "$2" "$1"; }

case "$(uname -m)" in
    arm64)  UV_FILE=uv-aarch64-apple-darwin; UV_SHA=9f29a3f22aff771cb5695eb5e3f77e359177e6d09ea0278b0aa3928ec6b63fb1 ;;
    x86_64) UV_FILE=uv-x86_64-apple-darwin;  UV_SHA=07fdb9ee2c47f75a690aa112499a47795d16f4d4c6003e1fb039d129a7f75f45 ;;
    *) fail "This Mac is not supported." ;;
esac

mkdir -p "$TOOLS" || fail "Could not create the folder $HOME_DIR."
TEMP="$TOOLS/temp"
rm -rf "$TOOLS/temp" && mkdir -p "$TEMP" || fail "Could not write to $HOME_DIR."

# 1. The code. Kept on later starts, so students never lose their own changes.
step 1
if [ ! -f "$HOME_DIR/tutorial.py" ]; then
    download "$CODE_ZIP" "$TEMP/code.zip" || fail "Could not download the code from GitHub. Check your internet connection and try again."
    run ditto -xk "$TEMP/code.zip" "$TEMP/code" || fail "The downloaded code could not be opened. Try again."
    run ditto "$TEMP/code"/*/ "$HOME_DIR" || fail "Could not copy the code to $HOME_DIR."
    [ -f "$HOME_DIR/tutorial.py" ] || fail "The download is missing the tutorial. Try again later."
fi
cd "$HOME_DIR" || fail "Could not open $HOME_DIR."
[ -f .env ] || { cp .env.example .env && chmod 600 .env; }

# 2. A private Python, managed by uv (https://docs.astral.sh/uv/)
step 2
if [ "$("$TOOLS/uv" --version 2>/dev/null | cut -d' ' -f2)" != "$UV_VERSION" ]; then
    download "https://github.com/astral-sh/uv/releases/download/$UV_VERSION/$UV_FILE.tar.gz" "$TEMP/uv.tar.gz" || fail "Could not download the Python installer. Check your internet connection and try again."
    echo "$UV_SHA  $TEMP/uv.tar.gz" | shasum -a 256 -c - >/dev/null || fail "The Python installer did not download correctly. Try again."
    tar -xzf "$TEMP/uv.tar.gz" -C "$TEMP" && mv "$TEMP/$UV_FILE/uv" "$TOOLS/uv" || fail "Could not unpack the Python installer."
fi
if ! .venv/bin/python -c "" 2>/dev/null; then  # missing, or the folder was moved
    rm -f "$TOOLS/installed.txt"
    run "$TOOLS/uv" venv --quiet --clear --python 3.12 --python-preference only-managed .venv || fail "Could not install Python. Check your internet connection and try again."
fi

# 3. The packages. Skipped when requirements.txt has not changed since the last install.
step 3
if ! cmp -s requirements.txt "$TOOLS/installed.txt"; then
    run "$TOOLS/uv" pip install --python .venv/bin/python -r requirements.txt || fail "Could not install the Python packages. You need about 2 GB of free space and a working internet connection."
    cp requirements.txt "$TOOLS/installed.txt"
    rm -rf "$TOOLS/cache"
fi

# 4. The embedding model, so the first live step is fast
step 4
if [ ! -f "$TOOLS/model-ready" ]; then
    run .venv/bin/python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')" || fail "Could not download the embedding model. Check your internet connection and try again."
    touch "$TOOLS/model-ready"
fi
rm -rf "$TOOLS/temp"
# The MCP server is started by Claude, not by this app, so .env must say where the model is.
grep -q '^HF_HOME=' .env || printf '\nHF_HOME="%s"\n' "$HF_HOME" >> .env

# 5. The tutorial prints @@READY and its address when it is listening
step 5
exec .venv/bin/python tutorial.py --from-app
