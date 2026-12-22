#!/usr/bin/env bash
# Build the public landing page as static files for GitHub Pages.
#   scripts/build-pages.sh [out-dir]      (default: web/out-pages)
# The signed-in app needs the backend, so it is left out: the build runs on a copy of web/ without app/(app) and
# app/(auth), with NEXT_PUBLIC_STATIC_SITE=1 so calls to action point to the GitHub repository.
set -euo pipefail
WEB="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$WEB/out-pages}"
OWNER_REPO="${PAGES_REPO:-kavan0910/Parity}"
BASE="/${OWNER_REPO#*/}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

rsync -a --exclude node_modules --exclude .next --exclude out --exclude out-pages --exclude tests --exclude '.env*' "$WEB/" "$TMP/web/"
cp -cR "$WEB/node_modules" "$TMP/web/node_modules" 2>/dev/null || cp -R "$WEB/node_modules" "$TMP/web/node_modules"
rm -rf "$TMP/web/app/(app)" "$TMP/web/app/(auth)"

cd "$TMP/web"
PAGES=1 PAGES_BASE_PATH="$BASE" NEXT_PUBLIC_STATIC_SITE=1 NEXT_PUBLIC_CONTACT_EMAIL= \
  NEXT_PUBLIC_SITE_URL="https://${OWNER_REPO%%/*}.github.io$BASE" NEXT_TELEMETRY_DISABLED=1 npx next build

rm -rf "$OUT" && cp -R out "$OUT" && touch "$OUT/.nojekyll"
echo "built $OUT (base path $BASE)"
