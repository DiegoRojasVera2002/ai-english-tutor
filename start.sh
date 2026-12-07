#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
GRAY='\033[0;90m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  AI English Tutor${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# ── Backend setup ─────────────────────────────────────
echo -e "\n${YELLOW}[1/3] Setting up backend...${NC}"

cd "$ROOT/backend"

if ! command -v uv &>/dev/null; then
  echo "  uv not found, installing..."
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi

if [ ! -d ".venv" ]; then
  echo "  Creating Python virtualenv (3.11)..."
  uv venv .venv --python 3.11
fi

source .venv/bin/activate

if ! python -c "import fastapi" 2>/dev/null; then
  echo "  Installing dependencies..."
  uv pip install -r requirements.txt
fi

if ! python -c "import faster_whisper" 2>/dev/null; then
  echo "  Installing faster-whisper..."
  uv pip install faster-whisper
fi

# ── Download model (visible progress in terminal) ─────
MODEL_CACHE="$HOME/.cache/huggingface/hub/models--Systran--faster-whisper-large-v3"
if [ ! -d "$MODEL_CACHE" ]; then
  echo -e "\n${YELLOW}[2/3] Downloading faster-whisper large-v3 (~3GB, first time only)...${NC}"
  python - <<'PYEOF'
from faster_whisper import WhisperModel
print("  Connecting to HuggingFace...", flush=True)
WhisperModel("large-v3", device="cpu", compute_type="int8")
print("  Download complete!", flush=True)
PYEOF
else
  echo -e "\n${YELLOW}[2/3] Model already downloaded, skipping.${NC}"
fi

# ── Start services ────────────────────────────────────
echo -e "\n${YELLOW}[3/3] Starting services...${NC}"

> "$ROOT/backend.log"
uvicorn main:app --host 0.0.0.0 --port 8000 >> "$ROOT/backend.log" 2>&1 &
BACKEND_PID=$!
echo -e "  ${GREEN}Backend → http://localhost:8000${NC}"

cd "$ROOT/frontend"

if [ ! -d "node_modules" ]; then
  echo "  Installing Node dependencies..."
  npm install --silent
fi

> "$ROOT/frontend.log"
npm run dev >> "$ROOT/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo -e "  ${GREEN}Frontend → http://localhost:3000${NC}"

# ── Wait for frontend ─────────────────────────────────
echo -e "\n  Waiting for services..."
for i in {1..30}; do
  if curl -s http://localhost:3000 > /dev/null 2>&1; then break; fi
  sleep 1
done

if command -v xdg-open &>/dev/null; then
  xdg-open http://localhost:3000 &>/dev/null &
fi

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  http://localhost:3000${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "  ${RED}Ctrl+C${NC} para parar\n"

# ── Cleanup ───────────────────────────────────────────
cleanup() {
  echo -e "\n${YELLOW}Stopping...${NC}"
  kill $BACKEND_PID $FRONTEND_PID $MONITOR_PID 2>/dev/null
  wait $BACKEND_PID $FRONTEND_PID 2>/dev/null
  echo -e "${GREEN}Done.${NC}"
  exit 0
}
trap cleanup SIGINT SIGTERM

# ── Monitor de recursos cada 5s ──────────────────────
monitor_resources() {
  while true; do
    CPU=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
    RAM=$(free -h | awk '/^Mem:/ {printf "%s/%s", $3, $2}')

    if command -v nvidia-smi &>/dev/null; then
      GPU_INFO=$(nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total \
        --format=csv,noheader,nounits 2>/dev/null | head -1)
      GPU_UTIL=$(echo "$GPU_INFO" | cut -d',' -f1 | tr -d ' ')
      GPU_MEM_USED=$(echo "$GPU_INFO" | cut -d',' -f2 | tr -d ' ')
      GPU_MEM_TOTAL=$(echo "$GPU_INFO" | cut -d',' -f3 | tr -d ' ')
      GPU_STR=" │ GPU ${GPU_UTIL}% VRAM ${GPU_MEM_USED}/${GPU_MEM_TOTAL}MB"
    else
      GPU_STR=""
    fi

    echo -e "\033[0;35m[stats]\033[0m CPU ${CPU}% │ RAM ${RAM}${GPU_STR}"
    sleep 5
  done
}
monitor_resources &
MONITOR_PID=$!

# ── Logs en tiempo real ───────────────────────────────
tail -n 0 -f "$ROOT/backend.log" "$ROOT/frontend.log" | awk \
  -v cyan="$(printf '\033[0;36m')" \
  -v gray="$(printf '\033[0;90m')" \
  -v nc="$(printf '\033[0m')" \
  -v b="$ROOT/backend.log" \
  -v f="$ROOT/frontend.log" \
  '/^==> .*backend/ { prefix=cyan "[backend]" nc; next }
   /^==> .*frontend/ { prefix=gray "[frontend]" nc; next }
   /^==>/ { next }
   { print prefix " " $0 }' &

wait $BACKEND_PID $FRONTEND_PID
