#!/usr/bin/env bash
# start.sh — launch FastAPI backend + Vite dev server together
set -euo pipefail

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}"
echo "  EthioCrop — starting backend + web dev server..."
echo -e "${NC}"

# ── Sanity checks ────────────────────────────────────────────────────────────

if [ ! -d "backend" ] || [ ! -d "web" ]; then
  echo -e "${RED}❌ Run this script from the project root directory.${NC}"
  exit 1
fi

MODEL_FILE="backend/models/crop_health_model_fixed.h5"
if [ ! -f "$MODEL_FILE" ]; then
  echo -e "${YELLOW}⚠️  Model not found at $MODEL_FILE${NC}"
  echo "   The backend will start but predictions will be unavailable."
fi

# ── Activate virtual environment ─────────────────────────────────────────────

if [ -d ".venv" ]; then
  # shellcheck disable=SC1091
  source .venv/bin/activate
  echo -e "${BLUE}✓ Virtual environment activated (.venv)${NC}"
elif [ -d "backend/venv" ]; then
  # shellcheck disable=SC1091
  source backend/venv/bin/activate
  echo -e "${BLUE}✓ Virtual environment activated (backend/venv)${NC}"
else
  echo -e "${RED}❌ No virtual environment found.${NC}"
  echo "   Create one with: python3.11 -m venv .venv && source .venv/bin/activate && pip install -r backend/requirements.txt"
  exit 1
fi

# ── Cleanup on exit ──────────────────────────────────────────────────────────

BACKEND_PID=""
WEB_PID=""

cleanup() {
  echo ""
  echo -e "${YELLOW}Stopping services...${NC}"
  [ -n "$BACKEND_PID" ] && kill "$BACKEND_PID" 2>/dev/null || true
  [ -n "$WEB_PID"     ] && kill "$WEB_PID"     2>/dev/null || true
  echo -e "${BLUE}✓ Done${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# ── Start backend ────────────────────────────────────────────────────────────

echo ""
echo -e "${BLUE}Starting FastAPI backend on port 8000...${NC}"
(cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000) > backend.log 2>&1 &
BACKEND_PID=$!

sleep 3

if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo -e "${RED}❌ Backend failed to start. Check backend.log for details.${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Backend running (PID: $BACKEND_PID)${NC}"

# ── Start web dev server ──────────────────────────────────────────────────────

echo ""
echo -e "${BLUE}Starting Vite web dev server on port 5173...${NC}"
(cd web && npm run dev) > web.log 2>&1 &
WEB_PID=$!

sleep 3

if ! kill -0 "$WEB_PID" 2>/dev/null; then
  echo -e "${RED}❌ Web server failed to start. Check web.log for details.${NC}"
  kill "$BACKEND_PID" 2>/dev/null || true
  exit 1
fi
echo -e "${GREEN}✓ Web server running (PID: $WEB_PID)${NC}"

# ── Print access URLs ────────────────────────────────────────────────────────

LAN_IP=$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" {print $2; exit}' || true)

echo ""
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo -e "${GREEN}  All services are running!${NC}"
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Web app:${NC}"
echo "  Desktop:  http://localhost:5173"
[ -n "$LAN_IP" ] && echo "  Mobile:   http://${LAN_IP}:5173  (same Wi-Fi)"
echo "  Log:      web.log"
echo ""
echo -e "${YELLOW}Backend API:${NC}"
echo "  Base URL: http://localhost:8000"
echo "  Docs:     http://localhost:8000/docs"
echo "  Log:      backend.log"
echo ""
echo -e "${RED}Press Ctrl+C to stop all services.${NC}"
echo ""

wait "$BACKEND_PID" "$WEB_PID"
