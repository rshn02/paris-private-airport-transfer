#!/usr/bin/env bash
#
# Soumet des URLs à IndexNow. À lancer après une mise en ligne.
#
#   scripts/indexnow.sh                  toutes les URLs du sitemap.xml local
#   scripts/indexnow.sh URL [URL...]     seulement les URLs indiquées

set -euo pipefail

HOST="www.parisprivateairporttransfer.com"
KEY="a0f215e57a36f12de631bb35c744ce0a"
PREFIX="https://${HOST}/"
KEY_LOCATION="${PREFIX}${KEY}.txt"
ENDPOINT="https://api.indexnow.org/indexnow"
BATCH_SIZE=10000

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITEMAP="${ROOT}/sitemap.xml"

explain() {
  case "$1" in
    200) echo "OK : URLs reçues." ;;
    202) echo "OK : URLs reçues, vérification de la clé en cours." ;;
    400) echo "Erreur : format de la requête invalide." ;;
    403) echo "Erreur : clé introuvable ou invalide. Vérifiez ${KEY_LOCATION}" ;;
    422) echo "Erreur : URL hors du domaine ${HOST}, ou clé qui ne correspond pas." ;;
    429) echo "Erreur : trop de requêtes. Réessayez plus tard." ;;
    000) echo "Erreur : aucune réponse du serveur (réseau ou délai dépassé)." ;;
    *)   echo "Réponse inattendue." ;;
  esac
}

# Une URL par ligne, sur la sortie standard.
read_sitemap() {
  tr '\r\n' '  ' < "$SITEMAP" \
    | { grep -o '<loc>[^<]*</loc>' || true; } \
    | sed -e 's/<loc>[[:space:]]*//' -e 's/[[:space:]]*<\/loc>//' -e 's/&amp;/\&/g'
}

if [ "$#" -gt 0 ]; then
  candidates="$(printf '%s\n' "$@")"
else
  if [ ! -f "$SITEMAP" ]; then
    echo "Fichier introuvable : $SITEMAP" >&2
    exit 1
  fi
  candidates="$(read_sitemap)"
fi

# Garde les URLs du site, sans doublon, et signale les autres.
urls=()
while IFS= read -r url; do
  [ -n "$url" ] || continue
  case "$url" in
    *[[:space:]]*) echo "Ignorée (espace dans l'URL) : $url" >&2 ;;
    "$PREFIX"*)    urls+=("$url") ;;
    *)             echo "Ignorée (hors du site) : $url" >&2 ;;
  esac
done < <(printf '%s\n' "$candidates" | awk '!seen[$0]++')

total=${#urls[@]}
if [ "$total" -eq 0 ]; then
  echo "Aucune URL à envoyer." >&2
  exit 1
fi

failed=0
for ((start = 0; start < total; start += BATCH_SIZE)); do
  batch=("${urls[@]:start:BATCH_SIZE}")
  list="$(printf '%s\n' "${batch[@]}" \
    | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/.*/"&"/' \
    | paste -s -d ',' -)"

  code="$(printf '{"host":"%s","key":"%s","keyLocation":"%s","urlList":[%s]}' \
      "$HOST" "$KEY" "$KEY_LOCATION" "$list" \
    | curl --silent --output /dev/null --write-out '%{http_code}' --max-time 30 \
        --request POST \
        --header 'Content-Type: application/json; charset=utf-8' \
        --data-binary @- "$ENDPOINT")" || code="000"

  echo "Lot $((start / BATCH_SIZE + 1)) : ${#batch[@]} URL(s), HTTP ${code}. $(explain "$code")"
  case "$code" in
    200|202) ;;
    *) failed=1; break ;;
  esac
done

exit "$failed"
