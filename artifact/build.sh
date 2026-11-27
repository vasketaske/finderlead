#!/usr/bin/env bash
# Builds a single self-contained HTML file (demo mode) into $1
set -e
OUT=${1:-dist}; mkdir -p "$OUT"
cd "$(dirname "$0")/.."
npx esbuild artifact/entry.tsx --bundle --minify --format=iife --charset=ascii --jsx=automatic --alias:next/link=./artifact/link-shim.tsx --define:process.env.NODE_ENV='"production"' --outfile="$OUT/app.js" --log-level=warning
npx @tailwindcss/cli -i artifact/styles.css -o "$OUT/app.css" --minify 2>/dev/null
python3 - "$OUT" <<'PY'
import sys
o=sys.argv[1]
js=open(o+'/app.js').read().replace('</script','<\\/script')
css=open(o+'/app.css').read()
import base64
icon=base64.b64encode(open('src/app/icon.svg','rb').read()).decode()
boot='try{var t=localStorage.getItem("finderlead-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}'
open(o+'/finderlead.html','w').write(f'''<title>FinderLead</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,{icon}">
<script>{boot}</script>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap">
<style>{css}</style>
<div id="root"></div>
<script>{js}</script>
''')
PY
echo "built $OUT/finderlead.html"
