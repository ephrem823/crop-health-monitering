#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}"
echo " EthioCrop Health Monitoring System - Starting Web & API..."
echo -e "${NC}"
echo ""

if [ ! -d "backend" ] || [ ! -d "web" ]; then
  echo -e "${RED}❌ Error: backend and web directories not found!${NC}"
  echo "Please run this script from the project root directory."
  exit 1
fi

cleanup() {
  echo ""
  echo -e "${YELLOW}Stopping services...${NC}"
  kill "$BACKEND_PID" 2>/dev/null
  kill "$WEB_PID" 2>/dev/null
  echo -e "${BLUE}✓ Services stopped${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

if [ -d ".venv" ]; then
  source .venv/bin/activate
  echo -e "${BLUE}✓ Virtual environment activated (.venv)${NC}"
elif [ -d "backend/venv" ]; then
  source backend/venv/bin/activate
  echo -e "${BLUE}✓ Virtual environment activated (backend/venv)${NC}"
else
  echo -e "${RED}❌ Virtual environment not found. Run: python -m venv .venv${NC}"
  exit 1
fi

echo ""

echo -e "${BLUE}Starting Backend (FastAPI on port 8000)...${NC}"
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

sleep 3

if ! ps -p "$BACKEND_PID" > /dev/null; then
  echo -e "${RED}❌ Backend failed to start. Check backend.log${NC}"
  exit 1
fi
echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"

echo ""

echo -e "${BLUE}Starting Web App (Vite on port 5173)...${NC}"
cd web
npm run dev > ../web.log 2>&1 &
WEB_PID=$!
cd ..

sleep 3

if ! ps -p "$WEB_PID" > /dev/null; then
  echo -e "${RED}❌ Web App failed to start. Check web.log${NC}"
  kill "$BACKEND_PID" 2>/dev/null
  exit 1
fi
echo -e "${GREEN}✓ Web App started (PID: $WEB_PID)${NC}"

LAN_IP=$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" {print $2; exit}')

echo ""
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo -e "${GREEN}All services are running!${NC}"
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Website App (Desktop & Mobile):${NC}"
echo "  • Desktop: http://localhost:5173"
if [ -n "$LAN_IP" ]; then
  echo "  • Mobile (same Wi-Fi): http://${LAN_IP}:5173"
fi
echo "  • Log: web.log"
echo ""
echo -e "${YELLOW}Backend API:${NC}"
echo "  • API: http://localhost:8000"
echo "  • Docs: http://localhost:8000/docs"
echo "  • Log: backend.log"
echo ""
echo -e "${RED}Press Ctrl+C to stop all services${NC}"
echo ""

wait "$BACKEND_PID" "$WEB_PID"
