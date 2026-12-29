#!/bin/sh
# Renders biggift-profile.html to a PDF with headless Chrome:  sh render.sh [out.pdf]
cd "$(dirname "$0")"
OUT="${1:-biggift-profile.pdf}"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$OUT" "file://$(pwd | sed 's/ /%20/g')/biggift-profile.html" 2>/dev/null
echo "$OUT"
