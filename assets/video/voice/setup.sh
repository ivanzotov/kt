#!/bin/sh
# Installs Caramel-2 (free, runs on this Mac, about 4 GB) once for all videos, and builds the speech check.
set -e
HOME_DIR="${CARAMEL_HOME:-$HOME/.local/share/caramel-2}"
HERE="$(cd "$(dirname "$0")" && pwd)"
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "Caramel-2 needs a Mac with Apple silicon"; exit 1; }
for tool in git uv ffmpeg swiftc; do command -v $tool >/dev/null || { echo "Install $tool first"; exit 1; }; done

if [ ! -f "$HOME_DIR/caramel.py" ]; then
  git clone -q https://github.com/naklecha/caramel-2.git "$HOME_DIR"
  git -C "$HOME_DIR" checkout -q f44268ee688ffb1d857c65905e0e35a5e5dd30f8
fi
cd "$HOME_DIR"
if ! .venv/bin/python -c 'import mlx, soundfile, huggingface_hub' 2>/dev/null; then
  uv venv -q --clear --python 3.12 .venv
  uv pip install -q --python .venv/bin/python -r requirements.txt
fi
if [ ! -f weights/voices.safetensors ] || [ ! -f weights/model.safetensors ] || [ ! -f weights/vocoder.safetensors ]; then
  .venv/bin/python -c "from huggingface_hub import snapshot_download as d; d('naklecha/caramel-2', allow_patterns=['config.json','tokenizer.json','*.safetensors'], local_dir='weights')"
fi
if [ ! -x listen ] || [ "$HERE/listen.swift" -nt listen ]; then
  swiftc -O -parse-as-library "$HERE/listen.swift" -o listen
fi
echo "Voice is ready in $HOME_DIR"
