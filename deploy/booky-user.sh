#!/usr/bin/env bash
# Crée un compte Booky (ou réinitialise son mot de passe) dans le conteneur api déployé par Coolify.
#
#   booky-user.sh <email> [nom] [--super-admin]
#
# Sans mot de passe en argument, un mot de passe est généré et affiché une seule fois.
# Le conteneur est trouvé par ses étiquettes compose : projet = UUID de l'application Coolify
# (BOOKY_APP_UUID, sinon le seul conteneur « api » qui tourne une image booky-api).
set -euo pipefail

if [ $# -lt 1 ] || [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
  sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi

filters=(--filter "label=com.docker.compose.service=api" --filter "status=running")
if [ -n "${BOOKY_APP_UUID:-}" ]; then
  found=$(docker ps -q "${filters[@]}" --filter "label=com.docker.compose.project=${BOOKY_APP_UUID}")
else
  found=$(docker ps "${filters[@]}" --format '{{.ID}} {{.Image}}' | awk '$2 ~ /booky-api/ { print $1 }')
fi
# shellcheck disable=SC2206 # identifiants hexadécimaux, sans espace
ids=($found)
if [ "${#ids[@]}" -ne 1 ]; then
  echo "Conteneur api introuvable ou ambigu (${#ids[@]} trouvés). Précisez BOOKY_APP_UUID=<uuid de l'app Coolify>." >&2
  exit 1
fi

tty=()
[ -t 1 ] && tty=(-t)
exec docker exec -i ${tty[@]+"${tty[@]}"} "${ids[0]}" node dist/create-user.js "$@"
