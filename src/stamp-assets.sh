#!/usr/bin/env bash
# Stamp the shared scripts in every page with a version of their content (toolbag-core.js?v=1a2b3c4d),
# so a deploy can't leave a browser running new page code against an old cached copy of a shared script.
# Run before every deploy (the deploy skill does) and after any build; safe to run again.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
for js in toolbag-core.js cloud.js firebase-config.js; do
  [ -f "$root/$js" ] || continue
  v=$(sha1sum "$root/$js" | cut -c1-8)
  for f in "$root"/*.html; do
    sed -i -E "s#src=\"${js//./\\.}(\?v=[0-9a-f]*)?\"#src=\"$js?v=$v\"#g" "$f"
  done
done
