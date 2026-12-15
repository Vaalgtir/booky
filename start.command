#!/bin/sh
# Double-clic (macOS) : construit et lance Booky avec Docker, puis ouvre le navigateur.
cd "$(dirname "$0")" || exit 1
PORT="${BOOKY_PORT:-8080}"
if ! docker info >/dev/null 2>&1; then
  echo "Docker ne répond pas : lancez Docker Desktop puis recommencez."
  read -r _
  exit 1
fi
echo "Démarrage de Booky (le premier lancement prend quelques minutes)…"
if BOOKY_PORT="$PORT" docker compose up -d --build --wait; then
  echo "Booky tourne sur http://localhost:$PORT (compte : admin@booky.local / booky)"
  open "http://localhost:$PORT" 2>/dev/null || xdg-open "http://localhost:$PORT" 2>/dev/null
else
  echo "Le démarrage a échoué. Journal : docker compose logs"
  read -r _
fi
