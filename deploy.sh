#!/usr/bin/env bash
# Despliegue de cv-ats a Google Cloud (Firebase Hosting).
#
# Es una app 100 % estática: no hay backend ni Cloud Run, solo el sitio.
# Mismo esquema que turnobot: build local + publicacion por la API REST de
# Firebase Hosting con un token de gcloud (no hace falta la CLI de Firebase).
#
# Requisitos:
#   - gcloud autenticado con permiso sobre el proyecto stalwart-coast-439901-d0
#
# Uso:
#   ./deploy.sh            # build + deploy
#   ./deploy.sh no-build   # deploy del build existente en dist/

set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT="stalwart-coast-439901-d0"
SITE="mihojadevidahoy"
MODE="${1:-build}"

if ! gcloud config get-value account >/dev/null 2>&1; then
  echo "✗ gcloud no autenticado. Ejecuta: gcloud auth login"
  exit 1
fi

if [[ "$MODE" != "no-build" ]]; then
  echo "== Build (ng build --configuration production) =="
  (cd "$DIR" && npm run build)
fi

if [[ ! -f "$DIR/dist/cv-ats/browser/index.html" ]]; then
  echo "✗ No existe dist/cv-ats/browser/index.html. Ejecuta: npm run build"
  exit 1
fi

# Las guías se prerenderizan como guia/<slug>/index.html. Firebase Hosting redirige
# con 301 de /guia/<slug> a /guia/<slug>/; para que la URL servida coincida con el
# canonical, se publican como guia/<slug>.html (cleanUrls quita la extensión).
if [[ -d "$DIR/dist/cv-ats/browser/guia" ]]; then
  find "$DIR/dist/cv-ats/browser/guia" -mindepth 2 -maxdepth 2 -name index.html | while read -r file; do
    target="${file%/index.html}.html"
    mv "$file" "$target"
    rmdir "$(dirname "$file")"
  done
  echo "== Guías aplanadas a guia/<slug>.html"
fi

echo "== Firebase Hosting: $SITE =="
export TOKEN="$(gcloud auth print-access-token)"
SITE="$SITE" node "$DIR/scripts/deploy-hosting.mjs"

echo "✓ Despliegue completado: https://$SITE.web.app"
