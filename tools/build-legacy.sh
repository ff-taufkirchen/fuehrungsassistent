#!/bin/sh
# Baut js/app.legacy.js: dieselbe App als ein Paket, übersetzt für ältere Browser (Chrome/WebView ab 64).
# Moderne Geräte laden weiter js/app.js direkt; js/boot.js entscheidet. Läuft automatisch per GitHub Action
# (.github/workflows/legacy-build.yml) nach jedem Push auf main; lokal: sh tools/build-legacy.sh
set -e
cd "$(dirname "$0")/.."
npx --yes esbuild@0.24.2 tools/legacy-entry.js --bundle --format=esm --target=chrome64 \
  --external:../vendor/pdfjs/* --external:../vendor/tesseract/* --legal-comments=none --charset=utf8 \
  --banner:js="// AUTOMATISCH ERZEUGT aus js/*.js (tools/build-legacy.sh) – nicht von Hand ändern." \
  --outfile=js/app.legacy.js
# Supabase-Bibliothek (klassisches Skript) ebenfalls übersetzt; sync.js nimmt sie, wenn window.__lkLegacy gesetzt ist
npx --yes esbuild@0.24.2 vendor/supabase/supabase.js --target=chrome64 --minify --legal-comments=none --charset=utf8 \
  --outfile=vendor/supabase/supabase.legacy.js
