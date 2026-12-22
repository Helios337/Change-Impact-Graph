#!/usr/bin/env bash
# Assembles the static demo site in dist/demo from the built UI bundle.
# Run through `npm run build:demo`, which builds the UI first.
set -euo pipefail
cd "$(dirname "$0")/.."

out=dist/demo
rm -rf "$out"
mkdir -p "$out"
cp demo/index.html demo/logo-icon.svg static/ui/src/theme.css "$out/"
cp -R static/ui/build "$out/app"
echo "Demo site ready in $out"
